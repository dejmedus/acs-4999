import { gql } from "@apollo/client";
import { useSubscription } from "@apollo/client/react";
import { PET_ADDED, PET_DELETED } from "./queries.js";

const LIVE_PET_FRAGMENT = gql`
  fragment LivePet on Pet {
    id
    name
    species
    createdBy {
      id
    }
  }
`;

export function usePetSubscriptions() {
  useSubscription(PET_ADDED, {
    onData: ({ client: { cache }, data }) => {
      const pet = data.data?.petAdded;
      if (!pet) return;

      const petRef = cache.writeFragment({
        data: pet,
        fragment: LIVE_PET_FRAGMENT,
      });

      cache.modify({
        fields: {
          pets(existing = [], { readField }) {
            if (existing.some((ref) => readField("id", ref) === pet.id)) {
              return existing;
            }
            return [...existing, petRef];
          },
        },
      });
    },
  });

  useSubscription(PET_DELETED, {
    onData: ({ client: { cache }, data }) => {
      const id = data.data?.petDeleted;
      if (!id) return;

      cache.evict({ id: cache.identify({ __typename: "Pet", id }) });
      cache.gc();
    },
  });
}
