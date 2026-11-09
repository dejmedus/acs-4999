import jwt from "jsonwebtoken";
import { GraphQLError } from "graphql";

export const signToken = (user) =>
  jwt.sign({ userId: user.id }, process.env.JWT_SECRET, { expiresIn: "7d" });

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

export const requireUser = (user) => {
  if (!user) {
    throw new GraphQLError("Login required", {
      extensions: { code: "UNAUTHENTICATED" }
    });
  }
  return user;
};

export const requireOwnerOrAdmin = (user, pet) => {
  requireUser(user);

  const isOwner = pet.createdBy?.toString() === user.id;

  if (!isOwner && user.role !== "admin") {
    throw new GraphQLError("You don't have permission", {
      extensions: { code: "FORBIDDEN" }
    });
  }
};

export const requireAdmin = (user) => {
  requireUser(user);

  if (user.role !== "admin") {
    throw new GraphQLError("Admin access required", {
      extensions: { code: "FORBIDDEN" }
    });
  }
};
