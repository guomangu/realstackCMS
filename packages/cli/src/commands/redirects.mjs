const endpoint = (site) => `/api/v1/admin/sites/${encodeURIComponent(site)}/cms-redirects`

export async function redirectsCommand({ client, sub, args = [] }) {
  const site = args[0]
  if (!site) throw Error('siteSlug required')
  if (sub === 'list') return client.get(endpoint(site))
  if (sub === 'add') return client.post(endpoint(site), {
    sourcePath: args[1], targetUrl: args[2], statusCode: Number(args[3]) || 301,
  })
  if (sub === 'delete') return client.delete(`${endpoint(site)}/${encodeURIComponent(args[1])}`)
  throw Error(`Unknown redirects command: ${sub}`)
}
