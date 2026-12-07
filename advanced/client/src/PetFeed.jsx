import { useQuery } from '@apollo/client/react'
import { GET_PETS_CONNECTION } from './queries.js'

export default function PetFeed() {
  const { data, loading, error, fetchMore } = useQuery(GET_PETS_CONNECTION, {
    variables: { first: 10 },
  })

  if (loading && !data) return <p>Loading...</p>
  if (error) return <p>Error: {error.message}</p>

  const { edges, pageInfo } = data.petsConnection

  return (
    <section>
      <ul>
        {edges.map(({ node }) => <li key={node.id}>{node.name}</li>)}
      </ul>
      {pageInfo.hasNextPage && (
        <button onClick={() => fetchMore({ variables: { after: pageInfo.endCursor } })}>
          Load more
        </button>
      )}
    </section>
  )
}
