import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'

type Deps = Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>
export function createCmsAuthorsRouter(deps: Deps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/authors/:handle', async (c) => {
    const handle = c.req.param('handle')
    if (!/^[a-zA-Z0-9_.-]{2,40}$/.test(handle)) throw new ApiError(400, 'INVALID_HANDLE', 'Handle invalide.')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id), wanted = handle.toLowerCase(), items: Record<string, unknown>[] = []
    let totalLikes = 0
    for (const entity of schema.entityTypes) {
      const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of docs.items) {
        const doc = redactPublicDocument(raw, entity), data = doc.data
        if (!authorValues(data).some((value) => value === wanted)) continue
        const slug = doc.slug ?? doc.id, title = String(data.title ?? (entity.mainField ? data[entity.mainField] : undefined) ?? slug)
        const excerpt = textValue(data.body ?? data.excerpt ?? data.summary ?? data.description).slice(0, 180), likes = positiveLikes(data.likes)
        const createdAt = (doc as typeof doc & { createdAt?: string }).createdAt ?? null
        const url = entity.pathPattern ? entity.pathPattern.replace(':slug', encodeURIComponent(slug)) : `/${entity.uid}/${encodeURIComponent(slug)}`
        items.push({ id: doc.id, entityUid: entity.uid, slug, title, excerpt, url, likes, createdAt }); totalLikes += likes
      }
    }
    return c.json({ siteSlug: site.slug, handle, totalDocuments: items.length, totalLikes, items })
  })
  return router
}
function authorValues(data: Record<string, unknown>): string[] {
  const contributors = Array.isArray(data.contributors) ? data.contributors : typeof data.contributors === 'string' ? data.contributors.split(',') : []
  return [data.author, data.username, data.handle, ...contributors].filter((value): value is string => typeof value === 'string').map((value) => value.trim().toLowerCase())
}
const textValue = (value: unknown): string => typeof value === 'string' ? value : ''
const positiveLikes = (value: unknown): number => { const likes = Number(value); return Number.isFinite(likes) && likes > 0 ? likes : 0 }
