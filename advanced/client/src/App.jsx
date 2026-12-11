import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { gql } from "@apollo/client";
import { ADD_PET, GET_PETS, DELETE_PET, ME } from "./queries.js";
import Auth from "./Auth.jsx";
import PetPages from "./PetPages.jsx";
import PetFeed from "./PetFeed.jsx";
import LiveActivity from "./LiveActivity.jsx";
import { usePetSubscriptions } from "./usePetSubscriptions.js";

export default function App() {
  const { data, loading, error } = useQuery(GET_PETS);
  usePetSubscriptions();
  const [name, setName] = useState("");
  const [species, setSpecies] = useState("cat");

  const [addPet, { error: addError }] = useMutation(ADD_PET, {
    refetchQueries: ["GetPetsPage", "GetPetsConnection"],
    update(cache, { data }) {
      if (!data?.addPet) return;

      cache.modify({
        fields: {
          pets(existingPets = []) {
            const newPetRef = cache.writeFragment({
              data: data.addPet,
              fragment: gql`
                fragment NewPet on Pet {
                  id
                  name
                  species
                }
              `
            });

            return [...existingPets, newPetRef];
          }
        }
      });
    }
  });

  const [deletePet] = useMutation(DELETE_PET, {
    update(cache, { data }, { variables }) {
      if (!data?.deletePet) return;

      cache.evict({
        id: cache.identify({
          __typename: "Pet",
          id: variables.id
        })
      });
      cache.gc();
    }
  });

  const { data: meData } = useQuery(ME);
  const currentUser = meData?.me;

  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      await addPet({
        variables: { name, species },
        optimisticResponse: {
          addPet: {
            __typename: "Pet",
            id: `temp-${Date.now()}`,
            name,
            species
          }
        }
      });
      setName("");
    } catch {}
  };

  if (loading) return <p>Loading...</p>;
  if (error) return <p>Error: {error.message}</p>;

  return (
    <>
      <Auth />
      <h1>Pets</h1>
      <form onSubmit={handleSubmit}>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Name"
          required
        />
        <select value={species} onChange={(e) => setSpecies(e.target.value)}>
          <option>cat</option>
          <option>dog</option>
          <option>bird</option>
          <option>rabbit</option>
          <option>other</option>
        </select>
        <button>Add Pet</button>
      </form>

      {addError && <p role="alert">Could not add pet: {addError.message}</p>}

      <LiveActivity />

      <h2>Pets by page</h2>
      <PetPages />
      <h2>Pets feed</h2>
      <PetFeed />

      <ul>
        {data.pets.map((pet) => (
          <li key={pet.id}>
            {pet.name} — {pet.species}
            {currentUser &&
              (currentUser.role === "admin" ||
                pet.createdBy?.id === currentUser.id) && (
                <button
                  disabled={pet.id.startsWith("temp-")}
                  onClick={() => deletePet({ variables: { id: pet.id } })}
                >
                  Delete
                </button>
              )}
          </li>
        ))}
      </ul>
    </>
  );
}
