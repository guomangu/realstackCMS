export async function graphqlCommand({ client, sub, args = [] }) {
  const [site, ...rest] = args
  if (!site) throw new Error('siteSlug required')
  const base = `/api/v1/admin/sites/${encodeURIComponent(site)}/persisted-queries`
  if (sub === 'list') return client.get(base)
  if (sub === 'register') {
    const [name, queryText, variablesSchema] = rest
    if (!name || !queryText) throw new Error('name and queryText required')
    return client.post(base, {
      name,
      query: queryText,
      ...(variablesSchema ? { variablesSchema: JSON.parse(variablesSchema) } : {}),
    })
  }
  if (sub === 'remove') {
    if (!rest[0]) throw new Error('queryId required')
    return client.delete(`${base}/${encodeURIComponent(rest[0])}`)
  }
  throw new Error(`Unknown graphql command: ${sub}`)
}
