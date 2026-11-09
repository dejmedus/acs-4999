import bcrypt from "bcryptjs";
import { GraphQLError } from "graphql";
import { signToken, requireUser, requireOwnerOrAdmin } from "./auth.js";

const resolvers = {
  Query: {
    pets: (_, __, { Pet }) => Pet.find().exec(),
    pet: (_, { id }, { Pet }) => Pet.findById(id).exec(),
    shelters: (_, __, { Shelter }) => Shelter.find().exec(),
    shelter: (_, { id }, { Shelter }) => Shelter.findById(id).exec(),
    me: (_, __, { user }) => user
  },
  Mutation: {
    addPet: (_, args, { Pet, user }) => {
      requireUser(user);
      return Pet.create({
        ...args,
        createdBy: user.id
      });
    },
    addShelter: (_, args, { Shelter, user }) => {
      requireAdmin(user);
      return Shelter.create(args);
    },
    updatePet: async (_, { id, ...fields }, { Pet, user }) => {
      requireUser(user);

      const pet = await Pet.findById(id).exec();
      if (!pet) return null;

      requireOwnerOrAdmin(user, pet);

      return Pet.findByIdAndUpdate(id, fields, {
        returnDocument: "after",
        runValidators: true
      }).exec();
    },
    deletePet: async (_, { id }, { Pet, user }) => {
      requireUser(user);

      const pet = await Pet.findById(id).exec();
      if (!pet) return false;

      requireOwnerOrAdmin(user, pet);

      await Pet.findByIdAndDelete(id).exec();
      return true;
    },
    register: async (_, { email, password }, { User }) => {
      const normalizedEmail = email.trim().toLowerCase();

      if (password.length < 8) {
        throw new GraphQLError("Use at least 8 characters", {
          extensions: { code: "BAD_USER_INPUT" }
        });
      }

      const passwordHash = await bcrypt.hash(password, 12);

      let user;
      try {
        user = await User.create({
          email: normalizedEmail,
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
    }
  },
  Pet: {
    shelter: (pet, _, { Shelter }) => {
      if (!pet.shelterId) return null;
      return Shelter.findById(pet.shelterId).exec();
    },
    createdBy: (pet, _, { User }) => {
      if (!pet.createdBy) return null;
      return User.findById(pet.createdBy).exec();
    }
  },
  Shelter: {
    pets: (shelter, _, { Pet }) => Pet.find({ shelterId: shelter.id }).exec()
  }
};

export default resolvers;
