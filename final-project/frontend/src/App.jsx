import { gql } from "@apollo/client";
import { useLazyQuery, useMutation, useQuery } from "@apollo/client/react";
import { useState } from "react";
import Article from "./components/Article";
import Footer from "./components/Footer";
import Header from "./components/Header";
import HomePage from "./components/HomePage";
import Auth from "./components/Auth";
import PathPages from "./components/PathPages";
import { ME } from "./queries";

const SEARCH_ARTICLES = gql`
  query SearchArticles($query: String!) {
    searchArticles(query: $query) {
      id
      title
    }
  }
`;

const CREATE_PATH = gql`
  mutation CreatePath($title: String!) {
    createPath(title: $title) {
      id
    }
  }
`;

function App() {
  const [query, setQuery] = useState("");
  const [pathId, setPathId] = useState(null);
  const { data: meData } = useQuery(ME);
  const user = meData?.me;

  const [searchArticles, { error, data }] = useLazyQuery(SEARCH_ARTICLES);
  const [createPath, { error: createError }] = useMutation(CREATE_PATH);

  async function start(title) {
    const res = await createPath({ variables: { title } });
    setPathId(res.data.createPath.id);
  }

  async function onSubmit(e) {
    e.preventDefault();
    const q = query.trim();
    if (!q || !user) return;

    try {
      const { data } = await searchArticles({ variables: { query: q } });
      const first = data?.searchArticles[0];
      if (first) await start(first.title);
    } catch {
      // Query and mutation errors are displayed below.
    }
  }

  if (pathId) {
    return (
      <>
        <Header onHome={() => setPathId(null)} />
        <Auth onSessionChange={() => setPathId(null)} />
        <Article pathId={pathId} />
        <Footer />
      </>
    );
  }

  return (
    <>
      <main>
        <Auth onSessionChange={() => setPathId(null)} />
        <HomePage
          query={query}
          onQueryChange={(e) => setQuery(e.target.value)}
          onSubmit={onSubmit}
          disabled={!user}
        />

        {/* {loading && <p>Searching...</p>} */}
        {(error || createError) && (
          <p className="status">{(error || createError).message}</p>
        )}

        {data && !data.searchArticles.length && (
          <p className="status">No results found.</p>
        )}
        <PathPages key={user?.id ?? "guest"} onOpen={setPathId} />
      </main>

      <Footer />
    </>
  );
}

export default App;
