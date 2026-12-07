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
export function communityFormStatsCommand({ client, siteSlug, uid }) {
  return client.get(`/api/v1/render/${encodeURIComponent(siteSlug)}/forms/${encodeURIComponent(uid)}/stats`)
}

export const COMMUNITY_HANDLERS = {
  stats: ({ client, siteSlug }) => communityStatsCommand({ client, siteSlug }),
  trending: ({ client, siteSlug, args, argValue }) => communityTrendingCommand({ client, siteSlug, entity: argValue(args, '--entity'), limit: argValue(args, '--limit') }),
  contributors: ({ client, siteSlug, args, argValue }) => communityContributorsCommand({ client, siteSlug, limit: argValue(args, '--limit') }),
  tags: ({ client, siteSlug, args, argValue }) => communityTagsCommand({ client, siteSlug, limit: argValue(args, '--limit') }),
  neighbors: ({ client, siteSlug, args }) => communityNeighborsCommand({ client, siteSlug, entityUid: args[1], slug: args[2] }),
  activity: ({ client, siteSlug, args, argValue }) => communityActivityCommand({ client, siteSlug, kind: argValue(args, '--kind'), limit: argValue(args, '--limit') }),
  comments: ({ client, siteSlug, args, argValue }) => communityCommentsCommand({ client, siteSlug, postSlug: argValue(args, '--post'), entityUid: argValue(args, '--entity') }),
  summary: ({ client, siteSlug }) => communitySummaryCommand({ client, siteSlug }),
  share: ({ client, siteSlug, args, argValue }) => communityShareCommand({ client, siteSlug, path: argValue(args, '--path'), title: argValue(args, '--title') }),
  nav: ({ client, siteSlug }) => communityNavCommand({ client, siteSlug }),
  'doc-stats': ({ client, siteSlug, args }) => communityDocStatsCommand({ client, siteSlug, entityUid: args[1], slug: args[2] }),
  forms: ({ client, siteSlug }) => communityFormsCommand({ client, siteSlug }),
}
Object.defineProperty(COMMUNITY_HANDLERS, 'form-stats', { value: ({ client, siteSlug, args }) => communityFormStatsCommand({ client, siteSlug, uid: args[1] }) })
export async function runCommunityCommand({ client, sub, args, argValue = (items, flag) => items.indexOf(flag) >= 0 ? items[items.indexOf(flag) + 1] : undefined }) {
  const [siteSlug] = args
  const handler = COMMUNITY_HANDLERS[sub]
  if (!handler) throw new Error(`Unknown community command: ${sub ?? ''}`)
  const result = await handler({ client, siteSlug, args, argValue })
  console.log(JSON.stringify(result, null, 2))
}
