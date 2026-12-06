import jwt from "jsonwebtoken";
import { GraphQLError } from "graphql";

export const requireUser = (user) => {
  if (!user) {
    throw new GraphQLError("Login required", {
      extensions: { code: "UNAUTHENTICATED" }
    });
  }
  return user;
};

export const requireOwner = (user, path) => {
  requireUser(user);
  if (path.createdBy?.toString() !== user.id) {
    throw new GraphQLError("You don't have permission to change this path", {
      extensions: { code: "FORBIDDEN" }
    });
  }
};

export const signToken = (user) =>
  jwt.sign({ userId: user.id }, process.env.JWT_SECRET, {
    expiresIn: "7d"
  });

export const getUser = async (authorization, User) => {
  const token = authorization?.startsWith("Bearer ")
    ? authorization.slice(7)
    : null;
  if (!token) return null;

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }

  return User.findById(payload.userId).exec();
};
