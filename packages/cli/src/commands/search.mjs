export async function searchCommand({ client, config, site, query, entity, limit, json = false }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const params = new URLSearchParams({ q: query })
  if (entity) params.set('entity', entity)
  if (limit) params.set('limit', String(limit))
  const payload = await client.get(`/api/v1/render/${encodeURIComponent(slug)}/search?${params}`)
  if (json) return JSON.stringify(payload, null, 2)
  const rows = Array.isArray(payload) ? payload : payload?.items ?? payload?.results ?? payload?.data ?? []
  return rows.map((row) => [row.title ?? row.name ?? row.label ?? 'Untitled', row.entity ?? row.entityUid, row.excerpt ?? row.summary].filter(Boolean).join(' — ')).join('\n') || 'No matches found.'
}
