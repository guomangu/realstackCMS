export async function analyticsCommand({ client, sub, args = [], argValue = (a, f) => a.includes(f) ? a[a.indexOf(f)+1] : undefined }) {
  const siteSlug = args[0]; if (!siteSlug) throw new Error('siteSlug required')
  if (sub === 'summary') return client.get(`/analytics/${siteSlug}/summary?range=${argValue(args, '--range') || '7d'}`)
  if (sub === 'top-pages') return client.get(`/analytics/${siteSlug}/top-pages?limit=${argValue(args, '--limit') || 5}`)
  if (sub === 'collect') return client.post(`/analytics/${siteSlug}/collect`, { path: argValue(args, '--path'), event: argValue(args, '--event') })
  throw new Error(`Unknown analytics command: ${sub}`)
}
