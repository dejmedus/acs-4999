import bcrypt from "bcryptjs";
import { GraphQLError } from "graphql";
import { signToken, requireUser, requireOwnerOrAdmin } from "./auth.js";
import { pubsub, PET_ADDED, PET_DELETED } from "./pubsub.js";

const encodeCursor = (id) => Buffer.from(String(id)).toString('base64')
const decodeCursor = (cursor) => Buffer.from(cursor, 'base64').toString('utf8')

const resolvers = {
  Subscription: {
    petAdded: {
      subscribe: () => pubsub.asyncIterableIterator(PET_ADDED),
    },
    petDeleted: {
      subscribe: () => pubsub.asyncIterableIterator(PET_DELETED),
    },
  },
  Query: {
    petsConnection: async (_, { first, after }, { Pet }) => {
      const limit = Math.min(Math.max(first, 1), 50)
      const filter = after ? { _id: { $gt: decodeCursor(after) } } : {}

      // Ask for one extra to find out if there's a next page
      const docs = await Pet.find(filter).sort({ _id: 1 }).limit(limit + 1)
      const hasNextPage = docs.length > limit
      const pets = docs.slice(0, limit)

      const edges = pets.map(pet => ({ node: pet, cursor: encodeCursor(pet.id) }))

      return {
        edges,
        pageInfo: {
          hasNextPage,
          endCursor: edges.length ? edges[edges.length - 1].cursor : null,
        },
      }
    },
    petsPage: async (_, { limit, offset }, { Pet }) => {
      const safeLimit = Math.min(Math.max(limit, 1), 50)  // between 1 and 50
      const [items, total] = await Promise.all([
        Pet.find().sort({ name: 1, _id: 1 }).skip(offset).limit(safeLimit),
        Pet.countDocuments(),
      ])
      return { items, total, hasMore: offset + items.length < total }
    },
    pets: (_, __, { Pet }) => Pet.find().exec(),
    pet: (_, { id }, { Pet }) => Pet.findById(id).exec(),
    shelters: (_, __, { Shelter }) => Shelter.find().exec(),
    shelter: (_, { id }, { Shelter }) => Shelter.findById(id).exec(),
    me: (_, __, { user }) => user
  },
  Mutation: {
    addPet: async (_, args, { Pet, user }) => {
      requireUser(user);
      const pet = await Pet.create({
        ...args,
        createdBy: user.id
      });
      await pubsub.publish(PET_ADDED, { petAdded: pet });
      return pet;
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
      await pubsub.publish(PET_DELETED, { petDeleted: id });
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
    shelter: (pet, _, { loaders }) => {
      if (!pet.shelterId) return null;
      return loaders.shelterById.load(pet.shelterId.toString());
    },
    createdBy: (pet, _, { User }) => {
      if (!pet.createdBy) return null;
      return User.findById(pet.createdBy).exec();
    }
  },
  Shelter: {
    pets: (shelter, _, { loaders }) => loaders.petsByShelterId.load(shelter.id)
  }
};

export default resolvers;
