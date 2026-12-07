### Wiki Rabbit Hole

Quickly go down Wikipedia rabbit holes

![Wikipedia rabbit hole with article links](./rabbithole.png)
<!-- ![AllPaths query in Apollo Studio](./query.png) -->

#### Local Dev

```sh
cd final-project/backend

# requires mongo community to be running
mongosh "mongodb://127.0.0.1:27017" --quiet --eval 'db.runCommand({ ping: 1 })'

npm i
touch .env
echo "MONGO_URI=mongodb://127.0.0.1:27017/wiki-rabbithole" > .env
node -e "console.log('JWT_SECRET=' + require('node:crypto').randomBytes(32).toString('hex'))" >> .env
npm run seed
npm start
```

Frontend (second terminal):

```sh
cd final-project/frontend
npm i
npm run dev
```

Seed accounts: `demo@example.com` and `demo2@example.com`, password `password`

#### Queries

```graphql
query Me {
  me {
    id
    email
  }
}
```

```graphql
query PathsPage($limit: Int!, $offset: Int!, $mine: Boolean!) {
  pathsPage(limit: $limit, offset: $offset, mine: $mine) {
    total
    hasMore
    items {
      id
      title
      createdBy { id }
    }
  }
}
```

```graphql
query MyPaths {
  paths {
    id
    title
    startedAt
    steps {
      article {
        id
        title
        summary
        links {
          title
        }
      }
    }
  }
}
```

```graphql
# searches wikipedia
query SearchArticles($query: String!) {
  searchArticles(query: $query) {
    id
    title
  }
}
```

```graphql
query GetPath($id: ID!) {
  path(id: $id) {
    id
    title
    startedAt
    steps {
      id
      article {
        title
        summary
      }
    }
  }
}
```

#### Mutations

```graphql
mutation Register($email: String!, $password: String!) {
  register(email: $email, password: $password) {
    token
    user { id email }
  }
}
```

```graphql
mutation Login($email: String!, $password: String!) {
  login(email: $email, password: $password) {
    token
    user { id email }
  }
}
```

```graphql
mutation CreatePath($title: String!) {
  createPath(title: $title) {
    id
    title
    createdBy { id }
    steps { id article { title } }
  }
}
```

```graphql
mutation AddStep($pathId: ID!, $articleTitle: String!) {
  addStep(pathId: $pathId, articleTitle: $articleTitle) {
    id
    steps {
      id
      article { title summary url }
    }
  }
}
```

```graphql
mutation DeletePath($id: ID!) {
  deletePath(id: $id)
}
```
