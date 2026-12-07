import { gql } from "@apollo/client";
import { useMutation, useQuery } from "@apollo/client/react";
import { ME } from "../queries";

const PATH_FIELDS = gql`
  fragment PathFields on Path {
    id
    title
    createdBy {
      id
    }
    steps {
      id
      article {
        id
        title
        summary
        url
        links {
          id
          title
        }
      }
    }
  }
`;

const GET_PATH = gql`
  ${PATH_FIELDS}
  query GetPath($id: ID!) {
    path(id: $id) {
      ...PathFields
    }
  }
`;

const ADD_STEP = gql`
  ${PATH_FIELDS}
  mutation AddStep($pathId: ID!, $articleTitle: String!) {
    addStep(pathId: $pathId, articleTitle: $articleTitle) {
      ...PathFields
    }
  }
`;

function Links({ articles, onPick, disabled }) {
  return (
    <div className="links">
      {articles.map((article) => (
        <button
          key={article.id}
          disabled={disabled}
          onClick={() => onPick(article.title)}
        >
          {article.title}
        </button>
      ))}
    </div>
  );
}

export default function Article({ pathId }) {
  const { data: meData } = useQuery(ME);
  const { loading, error, data } = useQuery(GET_PATH, {
    variables: { id: pathId },
    errorPolicy: "all"
  });
  const [addStep, { loading: adding, error: addError }] = useMutation(ADD_STEP);

  if (loading) return <p className="status">Loading...</p>;
  if (error && !data) return <p className="status">{error.message}</p>;
  if (!data?.path) return <p className="status">Path not found.</p>;

  const steps = data.path.steps.filter(({ article }) => article);
  const canEdit = Boolean(
    meData?.me && data.path.createdBy?.id === meData.me.id
  );

  async function handlePick(articleTitle) {
    const temporaryId = `temp-${crypto.randomUUID()}`;

    try {
      await addStep({
        variables: { pathId, articleTitle },
        optimisticResponse: {
          addStep: {
            ...data.path,
            __typename: "Path",
            steps: [
              ...data.path.steps,
              {
                __typename: "PathNode",
                id: temporaryId,
                article: {
                  __typename: "Article",
                  id: `${temporaryId}-article`,
                  title: articleTitle,
                  summary: null,
                  url: null,
                  links: []
                }
              }
            ]
          }
        }
      });
    } catch {
      // optimistic error
    }
  }

  return (
    <main className="article-page">
      {steps.map(({ id, article }, index) => (
        <section className="step" key={id} aria-busy={id.startsWith("temp-")}>
          <h2>{article.title}</h2>
          {!id.startsWith("temp-") && (
            <>
              <p>{article.summary}</p>
              {article.url && (
                <a
                  className="article-link"
                  href={article.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Read on Wikipedia
                </a>
              )}
            </>
          )}

          {canEdit && index === steps.length - 1 && (
            <>
              <Links
                articles={article.links}
                disabled={adding}
                onPick={handlePick}
              />
              {addError && <p className="status">{addError.message}</p>}
            </>
          )}
        </section>
      ))}
    </main>
  );
}
