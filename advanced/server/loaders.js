import DataLoader from "dataloader";

export function createLoaders({ Pet, Shelter }) {
  return {
    shelterById: new DataLoader(async (ids) => {
      const shelters = await Shelter.find({ _id: { $in: ids } });
      const byId = new Map(shelters.map((shelter) => [shelter.id, shelter]));
      return ids.map((id) => byId.get(id) ?? null);
    }),
    petsByShelterId: new DataLoader(async (shelterIds) => {
      const pets = await Pet.find({ shelterId: { $in: shelterIds } });
      const groups = new Map(shelterIds.map((id) => [id, []]));
      for (const pet of pets) {
        groups.get(pet.shelterId.toString())?.push(pet);
      }
      return shelterIds.map((id) => groups.get(id));
    }),
  };
}
