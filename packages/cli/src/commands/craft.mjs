const sitePath = (site) => encodeURIComponent(site)

export async function craftCommand({ client, sub, args = [] }) {
  const [site, identifier] = args
  if (!site) throw new Error('siteSlug required')
  if (sub === 'drafts') {
    if (!identifier) throw new Error('documentId required')
    return client.get(`/craft/${sitePath(site)}/drafts?documentId=${encodeURIComponent(identifier)}`)
  }
  if (sub === 'index-views') {
    if (!identifier) throw new Error('entityUid required')
    return client.get(`/craft/${sitePath(site)}/index-views?entityUid=${encodeURIComponent(identifier)}`)
  }
  throw new Error(`Unknown craft command: ${sub}`)
}
