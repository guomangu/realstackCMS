import { createHash } from 'node:crypto'
import { ApiError } from '../../lib/errors.js'

export const CRAFT_PLATFORM_TOOL_NAMES = ['cms_graphql', 'cms_staging', 'cms_document_comments', 'cms_media_transform'] as const

async function graphQuery(deps: any, site: any, args: Record<string, unknown>) {
  let query = String(args.query ?? '')
  const hash = (args.extensions as any)?.persistedQuery?.sha256Hash
  if (!query && typeof hash === 'string') query = (await deps.platform?.getPersisted(site.id, hash))?.query ?? ''
  if (!query) throw new ApiError(400, 'GRAPHQL_QUERY_REQUIRED', 'query or persisted hash required')
  if (hash && createHash('sha256').update(query).digest('hex') !== hash) throw new ApiError(400, 'PERSISTED_QUERY_HASH_MISMATCH', 'Hash mismatch')
  const schema = await deps.registry.getSchema(site.id), data: Record<string, unknown> = {}
  for (const match of query.matchAll(/([a-z][A-Za-z0-9_]*)\s*(?:\([^)]*\))?\s*\{/g)) {
    const uid = match[1]
    if (schema.entityTypes.some((entity: any) => entity.uid === uid)) data[uid] = await deps.documents.documents(site.id, uid).findMany({ limit: 100, status: 'published' })
  }
  return { data }
}

export async function callCraftPlatformTool(deps: any, name: string, args: Record<string, unknown>) {
  const site = await deps.sites.findBySlug(String(args.siteSlug))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
  const store = deps.platform
  if (!store) throw new ApiError(501, 'CONTENT_PLATFORM_DISABLED', 'Content platform store unavailable')
  if (name === 'cms_graphql') return graphQuery(deps, site, args)
  if (name === 'cms_staging') {
    if (args.action === 'snapshot') return store.saveSnapshot({ siteId: site.id, environment: String(args.environment), content: args.content ?? {} })
    if (args.action === 'list') return store.listSnapshots(site.id)
    if (args.action === 'diff') return { from: await store.getSnapshot(site.id, String(args.from)), to: await store.getSnapshot(site.id, String(args.to)) }
    if (args.action === 'promote') {
      const source = await store.getSnapshot(site.id, String(args.snapshotId))
      if (!source) throw new ApiError(404, 'STAGING_SNAPSHOT_NOT_FOUND', 'Snapshot not found')
      return store.saveSnapshot({ siteId: site.id, environment: String(args.targetEnvironment), content: source.content, promotedFromId: source.id })
    }
  }
  if (name === 'cms_document_comments') {
    if (args.action === 'list') return store.listComments(site.id, String(args.documentId))
    if (args.action === 'create') return store.addComment({ siteId: site.id, documentId: String(args.documentId), body: String(args.body), mentions: args.mentions ?? [] })
    if (args.action === 'resolve') return store.resolveComment(site.id, String(args.commentId))
  }
  if (name === 'cms_media_transform') return { mediaId: args.mediaId, width: args.width ?? 400, height: args.height ?? 300, fit: args.fit ?? 'crop' }
  throw new ApiError(400, 'UNKNOWN_TOOL', `Unknown platform tool: ${name}`)
}
