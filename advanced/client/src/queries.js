import { gql } from "@apollo/client";

export const GET_PETS_CONNECTION = gql`
  query GetPetsConnection($first: Int!, $after: String) {
    petsConnection(first: $first, after: $after) {
      edges {
        cursor
        node { id name species }
      }
      pageInfo { hasNextPage endCursor }
    }
  }
`

export const GET_PETS_PAGE = gql`
  query GetPetsPage($limit: Int!, $offset: Int!) {
    petsPage(limit: $limit, offset: $offset) {
      total
      hasMore
      items { id name species }
    }
  }
`

export const GET_PETS = gql`
  query GetPets {
    pets {
      id
      name
      species
      createdBy {
        id
      }
    }
  }
`;

export const ADD_PET = gql`
  mutation AddPet($name: String!, $species: String!) {
    addPet(name: $name, species: $species) {
      id
      name
      species
    }
  }
`;

export const DELETE_PET = gql`
  mutation DeletePet($id: ID!) {
    deletePet(id: $id)
  }
`;

export const PET_ADDED = gql`
  subscription OnPetAdded {
    petAdded {
      id
      name
      species
      createdBy {
        id
      }
    }
  }
`;

export const PET_DELETED = gql`
  subscription OnPetDeleted {
    petDeleted
  }
`;

export const ME = gql`
  query Me {
    me {
      id
      email
      role
    }
  }
`;

export const LOGIN = gql`
  mutation Login($email: String!, $password: String!) {
    login(email: $email, password: $password) {
      token
      user {
        id
        email
        role
      }
    }
  }
`;
