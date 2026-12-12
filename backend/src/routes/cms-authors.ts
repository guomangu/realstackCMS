import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import { collectAuthorHandles, slugifyHandle, summarizePublicDoc } from '../cms/documents/public-doc-summary.js'
import { publicMediaForReference } from '../cms/documents/public-media-hydration.js'

type Deps = Pick<RenderRouterDeps, 'sites' | 'registry' | 'service' | 'media' | 'socialInteractions'>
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
        const doc = summarizePublicDoc(raw, entity)
        if (!collectAuthorHandles(doc.data).some((value) => value === wanted || slugifyHandle(value) === wanted)) continue
        const image = await publicMediaForReference(doc.data.media, site.id, deps.media), state = await deps.socialInteractions?.getPostState(site.id, entity.uid, doc.id)
        const likes = doc.likes + (state?.likes ?? 0)
        items.push({ id: doc.id, entityUid: entity.uid, slug: doc.slug, title: doc.title, excerpt: doc.excerpt, url: doc.url, likes, createdAt: doc.createdAt, ...(image ? { imageUrl: image.url, imageAlt: image.altText } : {}) }); totalLikes += likes
      }
    }
    return c.json({ siteSlug: site.slug, handle, totalDocuments: items.length, totalLikes, items })
  })
  return router
}
