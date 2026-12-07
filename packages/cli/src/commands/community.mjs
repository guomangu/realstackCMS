export function communityStatsCommand({ client, siteSlug }) {
  if (!siteSlug) throw new Error('Usage: realstack community stats <siteSlug>')
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/community-stats`)
}

export function communityTrendingCommand({ client, siteSlug, entity, limit }) {
  const query = new URLSearchParams()
  if (entity) query.set('entity', entity)
  if (limit !== undefined) query.set('limit', String(limit))
  const suffix = query.size ? `?${query}` : ''
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/trending${suffix}`)
}
export function communityContributorsCommand({ client, siteSlug, limit }) {
  const query = limit !== undefined ? `?limit=${encodeURIComponent(String(limit))}` : ''
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/contributors${query}`)
}
export function communityTagsCommand({ client, siteSlug, limit }) {
  const query = limit !== undefined ? `?limit=${encodeURIComponent(String(limit))}` : ''
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/tags${query}`)
}
export function communityNeighborsCommand({ client, siteSlug, entityUid, slug }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/neighbors/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`)
}
export function communityActivityCommand({ client, siteSlug, kind, limit }) {
  const query = new URLSearchParams()
  if (kind) query.set('kind', kind)
  if (limit !== undefined) query.set('limit', String(limit))
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/activity${query.size ? `?${query}` : ''}`)
}
export function communityCommentsCommand({ client, siteSlug, postSlug, entityUid }) {
  const query = new URLSearchParams()
  if (postSlug) query.set('postSlug', postSlug)
  if (entityUid) query.set('entity', entityUid)
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/comments${query.size ? `?${query}` : ''}`)
}
export function communitySummaryCommand({ client, siteSlug }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/summary`)
}
export function communityShareCommand({ client, siteSlug, path, title }) {
  const query = new URLSearchParams()
  if (path) query.set('path', path)
  if (title) query.set('title', title)
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/share-meta${query.size ? `?${query}` : ''}`)
}
export function communityNavCommand({ client, siteSlug }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/navigation`)
}
export function communityDocStatsCommand({ client, siteSlug, entityUid, slug }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/doc-stats/${encodeURIComponent(entityUid)}/${encodeURIComponent(slug)}`)
}
export function communityFormsCommand({ client, siteSlug }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/forms`)
}

export async function runCommunityCommand({ client, sub, args, argValue = (items, flag) => items.indexOf(flag) >= 0 ? items[items.indexOf(flag) + 1] : undefined }) {
  const [siteSlug] = args
  const result = sub === 'stats' ? await communityStatsCommand({ client, siteSlug })
    : sub === 'trending' ? await communityTrendingCommand({ client, siteSlug, entity: argValue(args, '--entity'), limit: argValue(args, '--limit') })
      : sub === 'contributors' ? await communityContributorsCommand({ client, siteSlug, limit: argValue(args, '--limit') })
        : sub === 'tags' ? await communityTagsCommand({ client, siteSlug, limit: argValue(args, '--limit') })
          : sub === 'neighbors' ? await communityNeighborsCommand({ client, siteSlug, entityUid: args[1], slug: args[2] })
            : sub === 'activity' ? await communityActivityCommand({ client, siteSlug, kind: argValue(args, '--kind'), limit: argValue(args, '--limit') })
              : sub === 'comments' ? await communityCommentsCommand({ client, siteSlug, postSlug: argValue(args, '--post'), entityUid: argValue(args, '--entity') })
                : sub === 'summary' ? await communitySummaryCommand({ client, siteSlug })
                  : sub === 'share' ? await communityShareCommand({ client, siteSlug, path: argValue(args, '--path'), title: argValue(args, '--title') })
                    : sub === 'nav' ? await communityNavCommand({ client, siteSlug })
                      : sub === 'doc-stats' ? await communityDocStatsCommand({ client, siteSlug, entityUid: args[1], slug: args[2] })
                        : sub === 'forms' ? await communityFormsCommand({ client, siteSlug })
      : (() => { throw new Error(`Unknown community command: ${sub ?? ''}`) })()
  console.log(JSON.stringify(result, null, 2))
}
