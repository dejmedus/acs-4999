import { useState } from "react";
import { useMutation, useQuery } from "@apollo/client/react";
import { DELETE_PATH, GET_PATHS_PAGE, ME } from "../queries";

const PAGE_SIZE = 5;

export default function PathPages({ onOpen }) {
  const [page, setPage] = useState(0);
  const [mine, setMine] = useState(false);
  const { data: meData } = useQuery(ME);
  const [deletePath, { loading: deleting, error: deleteError }] = useMutation(
    DELETE_PATH,
    {
      refetchQueries: ["GetPathsPage"],
      awaitRefetchQueries: true
    }
  );
  const { data, loading, error } = useQuery(GET_PATHS_PAGE, {
    variables: { limit: PAGE_SIZE, offset: page * PAGE_SIZE, mine },
    // Refresh saved paths when returning home after creating one.
    fetchPolicy: "cache-and-network"
  });

  if (error)
    return (
      <p className="status" role="alert">
        {error.message}
      </p>
    );
  const result = data?.pathsPage;
  if (!result) return <p className="status">Loading saved paths...</p>;

  const totalPages = Math.max(1, Math.ceil(result.total / PAGE_SIZE));

  async function handleDelete(id) {
    try {
      await deletePath({ variables: { id } });
      if (result.items.length === 1 && page > 0) setPage((p) => p - 1);
    } catch {
      // delete error
    }
  }

  return (
    <section
      className="path-pages"
      aria-label="Rabbit holes"
      aria-busy={loading}
      style={{ opacity: loading ? 0.5 : 1 }}
    >
      <div className="path-tabs" role="group" aria-label="Rabbit hole lists">
        <button
          aria-pressed={!mine}
          disabled={deleting}
          onClick={() => {
            setMine(false);
            setPage(0);
          }}
        >
          All rabbit holes
        </button>
        <button
          aria-pressed={mine}
          disabled={deleting || !meData?.me}
          onClick={() => {
            setMine(true);
            setPage(0);
          }}
        >
          My rabbit holes
        </button>
      </div>
      {result.total === 0 ? (
        <p>No saved paths yet.</p>
      ) : (
        <ul>
          {result.items.map((path) => (
            <li key={path.id}>
              <button className="auth-link" onClick={() => onOpen(path.id)}>
                {path.title}
              </button>
              {mine && meData?.me && path.createdBy?.id === meData.me.id && (
                <button
                  className="path-delete"
                  disabled={loading || deleting}
                  onClick={() => handleDelete(path.id)}
                >
                  Delete
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      {deleteError && <p role="alert">{deleteError.message}</p>}
      <button
        onClick={() => setPage((p) => p - 1)}
        disabled={loading || deleting || page === 0}
      >
        Prev
      </button>
      <span>
        {" "}
        Page {page + 1} of {totalPages}{" "}
      </span>
      <button
        onClick={() => setPage((p) => p + 1)}
        disabled={loading || deleting || !result.hasMore}
      >
        Next
      </button>
    </section>
  );
}
