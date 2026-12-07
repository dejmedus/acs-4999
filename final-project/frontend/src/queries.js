import { gql } from "@apollo/client";

export const GET_PATHS_PAGE = gql`
  query GetPathsPage($limit: Int!, $offset: Int!, $mine: Boolean!) {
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
`;

export const DELETE_PATH = gql`
  mutation DeletePath($id: ID!) {
    deletePath(id: $id)
  }
`;

export const ME = gql`
  query Me {
    me { id email }
  }
`;

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user { id email }
    }
  }
`;

export const REGISTER = gql`
  mutation Register($email: String!, $password: String!) {
    register(email: $email, password: $password) {
      token
      user { id email }
    }
  }
`;
