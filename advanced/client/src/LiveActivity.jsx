import { useSubscription } from "@apollo/client/react";
import { PET_ADDED } from "./queries.js";

export default function LiveActivity() {
  const { data, loading, error } = useSubscription(PET_ADDED);

  if (error) return <p>Live updates unavailable: {error.message}</p>;
  if (loading || !data) return <p>Listening for new pets…</p>;
  return <p>🐾 Just added: {data.petAdded.name} the {data.petAdded.species}</p>;
}
