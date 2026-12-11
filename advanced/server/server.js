import { ApolloServer } from "@apollo/server";
import { ApolloServerPluginDrainHttpServer } from "@apollo/server/plugin/drainHttpServer";
import { expressMiddleware } from "@as-integrations/express5";
import { makeExecutableSchema } from "@graphql-tools/schema";
import { useServer } from "graphql-ws/use/ws";
import { WebSocketServer } from "ws";
import { createServer } from "node:http";
import express from "express";
import cors from "cors";
import mongoose from "mongoose";
import "dotenv/config";
import typeDefs from "./schema.js";
import resolvers from "./resolvers.js";
import Pet from "./models/Pet.js";
import Shelter from "./models/Shelter.js";
import User from "./models/User.js";
import { getUser } from "./auth.js";

await mongoose.connect(process.env.MONGO_URI);
console.log("Connected to MongoDB");
mongoose.set("debug", true);

const schema = makeExecutableSchema({ typeDefs, resolvers });
const models = { Pet, Shelter, User };
const app = express();
const httpServer = createServer(app);

const wsServer = new WebSocketServer({ server: httpServer, path: "/graphql" });
const wsCleanup = useServer({
  schema,
  context: async (ctx) => ({
    ...models,
    user: await getUser(ctx.connectionParams?.authorization, User),
  }),
}, wsServer);

const server = new ApolloServer({
  schema,
  plugins: [
    ApolloServerPluginDrainHttpServer({ httpServer }),
    {
      async serverWillStart() {
        return {
          async drainServer() {
            await wsCleanup.dispose();
          },
        };
      },
    },
  ],
});

await server.start();

app.use(
  "/graphql",
  cors(),
  express.json(),
  expressMiddleware(server, {
    context: async ({ req }) => ({
      ...models,
      user: await getUser(req.headers.authorization, User),
    }),
  }),
);

const PORT = process.env.PORT || 4000;
httpServer.listen(PORT, () => {
  console.log(`Server ready at http://localhost:${PORT}/graphql`);
});
