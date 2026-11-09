const typeDefs = `#graphql
type Shelter {
  id: ID!
  name: String!
  city: String!
  pets: [Pet!]!
}

type Pet {
  id: ID!
  name: String!
  species: String!
  age: Int
  shelter: Shelter
  createdBy: User
}

type User {
  id: ID!
  email: String!
  role: String!
}

type AuthPayload {
  token: String!
  user: User!
}

type Query {
  pets: [Pet!]!
  pet(id: ID!): Pet
  shelters: [Shelter!]!
  shelter(id: ID!): Shelter
  me: User
}


type Mutation {
  addPet(name: String!, species: String!, age: Int, shelterId: ID): Pet!
  updatePet(id: ID!, name: String, species: String, age: Int, shelterId: ID): Pet
  deletePet(id: ID!): Boolean!
  addShelter(name: String!, city: String!): Shelter!
  register(email: String!, password: String!): AuthPayload!
 login(email: String!, password: String!): AuthPayload!
}
`;

export default typeDefs;
