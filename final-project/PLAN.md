### Plan

#### Types and fields

```graphql
type Article {
  id: ID!
  title: String!
  summary: String
  url: String
  links: [Article!]!
}

type User {
  id: ID!
  email: String!
}

type Auth {
  token: String!
  user: User!
}

type Path {
  id: ID!
  title: String!
  startedAt: String!
  steps: [PathNode!]!
  createdBy: User
}

type PathNode {
  id: ID!
  article: Article
}

type PathPage {
  items: [Path!]!
  total: Int!
  hasMore: Boolean!
}
```
#### Relationships

- Article → [Article] (related articles)
- Path → [PathNode] (embeded steps)
- PathNode → Article (article title)
- Path → User (referenced by user ID)

#### Queries

```graphql
type Query {
  me: User
  article(title: String!): Article
  searchArticles(query: String!): [Article!]!
  paths: [Path!]!
  pathsPage(limit: Int = 10, offset: Int = 0, mine: Boolean = false): PathPage!
  path(id: ID!): Path
}
```

#### Mutations

```graphql
type Mutation {
  register(email: String!, password: String!): Auth!
  login(email: String!, password: String!): Auth!
  createPath(title: String!): Path!
  addStep(pathId: ID!, articleTitle: String!): Path!
  deletePath(id: ID!): Boolean!
}
```

#### Decisions

- **All and My:** Anyone can browse All rabbit holes and read individual paths, however users can only delete their own rabbit holes.
- **Pagination:** Use offset pagination rather than cursor/infinite scroll because Wikipedia is really being queried.
