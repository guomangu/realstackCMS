export async function searchCommand({ client, config, site, query, entity, limit, tag, sort, json = false }) {
  if (sort && !['relevance', 'recent', 'likes'].includes(sort)) throw new Error(`Invalid search sort: ${sort}. Expected relevance, recent, or likes.`)
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const params = new URLSearchParams()
  if (query) params.set('q', query)
  if (entity) params.set('entity', entity)
  if (limit) params.set('limit', String(limit))
  if (tag) params.set('tag', tag)
  if (sort) params.set('sort', sort)
  const payload = await client.get(`/api/v1/render/${encodeURIComponent(slug)}/search?${params}`)
  if (json) return JSON.stringify(payload, null, 2)
  const rows = Array.isArray(payload) ? payload : payload?.items ?? payload?.results ?? payload?.data ?? []
  return rows.map((row) => [row.title ?? row.name ?? row.label ?? 'Untitled', row.entity ?? row.entityUid, row.excerpt ?? row.summary].filter(Boolean).join(' — ')).join('\n') || 'No matches found.'
}

export function runSearchCommand({ client, config, siteArg, rest, argValue }) {
  const explicitSite = argValue(rest, '--site')
  const positional = rest.filter((value, index) => !value.startsWith('--') && !['--site', '--entity', '--limit', '--tag', '--sort'].includes(rest[index - 1]))
  const legacyQuery = explicitSite ? [siteArg, ...positional].filter(Boolean).join(' ') : undefined
  return searchCommand({ client, config, site: explicitSite ?? siteArg, query: legacyQuery ?? positional.join(' '), tag: argValue(rest, '--tag'), entity: argValue(rest, '--entity'), limit: argValue(rest, '--limit'), sort: argValue(rest, '--sort'), json: rest.includes('--json') })
}
