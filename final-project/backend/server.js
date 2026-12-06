import fs from "fs";
import { ApolloServer } from "@apollo/server";
import { startStandaloneServer } from "@apollo/server/standalone";
import { GraphQLError } from "graphql";
import "dotenv/config";
import mongoose from "mongoose";
import Path from "./models/Path.js";
import User from "./models/User.js";
import bcrypt from "bcryptjs";
import { signToken, getUser, requireUser, requireOwner } from "./auth.js";

const typeDefs = fs.readFileSync(
  new URL("./schema.graphql", import.meta.url),
  "utf-8"
);

const WIKI = "https://en.wikipedia.org";
const headers = { "User-Agent": "Student project" };

async function searchWiki(search, limit = 10) {
  const params = new URLSearchParams({
    action: "query",
    list: "search",
    srsearch: search,
    srlimit: String(limit),
    format: "json",
    origin: "*"
  });
  const res = await fetch(`${WIKI}/w/api.php?${params}`, { headers });

  const data = await res.json();
  return (data.query?.search ?? []).map(({ pageid, title }) => ({
    id: pageid,
    title
  }));
}

async function fetchArticle(title) {
  const res = await fetch(
    `${WIKI}/api/rest_v1/page/summary/${encodeURIComponent(title)}`,
    { headers }
  );
  if (!res.ok) return null;

  const data = await res.json();
  return {
    id: data.pageid,
    title: data.title,
    summary: data.extract,
    url: data.content_urls.desktop.page
  };
}

async function fetchLinks(title, limit = 12) {
  const res = await fetch(
    `${WIKI}/api/rest_v1/page/html/${encodeURIComponent(title)}`,
    { headers }
  );
  if (!res.ok) return [];

  const html = await res.text();
  const links = new Set();

  paragraphs: for (const [, paragraph] of html.matchAll(
    /<p[^>]*>([\s\S]*?)<\/p>/g
  )) {
    for (const [, href] of paragraph.matchAll(/<a[^>]+href="\.\/([^"#?]+)"/g)) {
      const linkTitle = decodeURIComponent(href).replaceAll("_", " ");
      const isYear = /^\d{1,4}$/.test(linkTitle);
      const notProperTitle =
        links.has(linkTitle) ||
        linkTitle === title ||
        linkTitle.includes(":") ||
        isYear;

      if (notProperTitle) {
        continue;
      }

      links.add(linkTitle);

      if (links.size >= limit) break paragraphs;
    }
  }
  return [...links].map((title) => ({ id: title, title }));
}

const resolvers = {
  Query: {
    me: (_, __, { user }) => user,
    searchArticles: (_, { query }) => searchWiki(query),
    article: (_, { title }) => fetchArticle(title),
    paths: (_, __, { Path }) => Path.find().exec(),
    path: (_, { id }, { Path }) => Path.findById(id).exec()
  },

  Mutation: {
    login: async (_, { email, password }, { User }) => {
      const user = await User.findOne({
        email: email.trim().toLowerCase()
      }).exec();

      if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
        throw new GraphQLError("Invalid email or password", {
          extensions: { code: "UNAUTHENTICATED" }
        });
      }

      return { token: signToken(user), user };
    },

    register: async (_, { email, password }, { User }) => {
      const passwordHash = await bcrypt.hash(password, 12);
      let user;
      try {
        user = await User.create({
          email: email.trim().toLowerCase(),
          passwordHash
        });
      } catch (error) {
        if (error.code === 11000) {
          throw new GraphQLError("Email already registered", {
            extensions: { code: "BAD_USER_INPUT" }
          });
        }
        throw error;
      }

      return { token: signToken(user), user };
    },

    createPath: (_, { title }, { Path, user }) => {
      requireUser(user);
      return Path.create({
        title,
        steps: [{ articleTitle: title }],
        createdBy: user.id
      });
    },

    addStep: async (_, { pathId, articleTitle }, { Path, user }) => {
      requireUser(user);
      const path = await Path.findById(pathId).exec();
      if (!path) throw new GraphQLError("Path not found");
      requireOwner(user, path);

      return Path.findByIdAndUpdate(
        pathId,
        { $push: { steps: { articleTitle } } },
        { returnDocument: "after", runValidators: true }
      ).exec();
    },

    deletePath: async (_, { id }, { Path, user }) => {
      requireUser(user);
      const path = await Path.findById(id).exec();
      if (!path) return false;
      requireOwner(user, path);

      const deletedPath = await Path.findByIdAndDelete(id).exec();
      return deletedPath !== null;
    }
  },

  Path: {
    startedAt: (path) => path.startedAt.toISOString(),
    createdBy: (path, _, { User }) => {
      if (!path.createdBy) return null;
      return User.findById(path.createdBy).exec();
    }
  },

  PathNode: {
    article: ({ articleTitle }) => fetchArticle(articleTitle)
  },

  Article: {
    links: ({ title }) => fetchLinks(title)
  }
};

await mongoose.connect(process.env.MONGO_URI);
console.log("Connected to MongoDB");

const server = new ApolloServer({ typeDefs, resolvers });
const { url } = await startStandaloneServer(server, {
  listen: { port: 4000 },
  context: async ({ req }) => ({
    Path,
    User,
    user: await getUser(req.headers.authorization, User)
  })
});
console.log(`Server ready at: ${url}`);
