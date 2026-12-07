export async function auditCommand({ client, site, limit = 100, action, format = 'table' }) {
  const query = new URLSearchParams({ limit: String(limit) })
  if (action) query.set('action', action)
  const result = await client.get(`/api/v1/admin/sites/${encodeURIComponent(site)}/audit-logs?${query}`)
  const rows = result.data ?? result.logs ?? result
  if (format === 'json') return JSON.stringify(rows, null, 2)
  if (format === 'csv') return [Object.keys(rows[0] ?? {}).join(','), ...rows.map((r) => Object.values(r).join(','))].join('\n')
  return rows.map((r) => `${r.createdAt ?? ''} ${r.action ?? ''} ${r.actor ?? ''}`).join('\n')
}

export function auditLinksCommand({ client, config, site }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  return client.get(`/api/v1/admin/sites/${encodeURIComponent(slug)}/audit/links`)
}
