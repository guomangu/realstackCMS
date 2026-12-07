export function manifestCommand({ client, siteSlug }) {
  if (!siteSlug) throw new Error('Usage: realstack manifest <siteSlug>')
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/manifest.json`)
}
