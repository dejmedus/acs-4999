import { ApolloClient, HttpLink, InMemoryCache } from "@apollo/client";
import { SetContextLink } from "@apollo/client/link/context";
import { relayStylePagination } from '@apollo/client/utilities'

const authLink = new SetContextLink((previousContext) => {
  const token = localStorage.getItem("token");

  return {
    headers: {
      ...previousContext.headers,
      authorization: token ? `Bearer ${token}` : ""
    }
  };
});

const httpLink = new HttpLink({
  uri: "http://localhost:4000/"
});

const client = new ApolloClient({
  link: authLink.concat(httpLink),
  cache: new InMemoryCache({
    typePolicies: {
      Query: {
        fields: {
          petsConnection: relayStylePagination(),
        },
      },
    },
  }),
});

export default client;
