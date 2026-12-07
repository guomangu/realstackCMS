export async function auditDlqCommand({ client, config, site, status, replayAll = false }) {
  const slug = site ?? config?.siteSlug ?? 'mon-site'
  const path = `/api/v1/admin/sites/${encodeURIComponent(slug)}/dlq`
  if (replayAll) return client.post(`${path}/replay-all`, {})
  const query = status ? `?status=${encodeURIComponent(status)}` : ''
  return client.get(`${path}${query}`)
}
