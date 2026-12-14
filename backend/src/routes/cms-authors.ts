import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import { collectAuthorHandles, slugifyHandle, summarizePublicDoc } from '../cms/documents/public-doc-summary.js'
import { hydratePublicMedia, isExpiredStory, publicMediaForReference } from '../cms/documents/public-media-hydration.js'

type Deps = Pick<RenderRouterDeps, 'sites' | 'registry' | 'service' | 'media' | 'socialInteractions'>
export function createCmsAuthorsRouter(deps: Deps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/authors/:handle', async (c) => {
    const handle = c.req.param('handle')
    if (!/^[a-zA-Z0-9_.-]{2,40}$/.test(handle)) throw new ApiError(400, 'INVALID_HANDLE', 'Handle invalide.')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id), wanted = handle.toLowerCase(), authored: Array<{ entityUid: string; doc: ReturnType<typeof summarizePublicDoc>; image: Awaited<ReturnType<typeof publicMediaForReference>> }> = []
    for (const entity of schema.entityTypes) {
      const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of docs.items) {
        if (entity.uid === 'story' && isExpiredStory(raw, Date.now(), entity.uid)) continue
        const safeRaw = await hydratePublicMedia(raw, site.id, deps.media, entity.uid)
        const doc = summarizePublicDoc(safeRaw, entity)
        if (!collectAuthorHandles(doc.data).some((value) => value === wanted || slugifyHandle(value) === wanted)) continue
        const image = await publicMediaForReference(doc.data.media, site.id, deps.media, entity.uid)
        authored.push({ entityUid: entity.uid, doc, image })
      }
    }
    const likeCounts = deps.socialInteractions
      ? await deps.socialInteractions.getLikeCountsForDocuments(site.id, authored.map(({ entityUid, doc }) => ({ entityUid, documentId: doc.id })))
      : []
    const likesByDocument = new Map(likeCounts.map((entry) => [`${entry.entityUid}\u0000${entry.documentId}`, entry.likes]))
    const items: Record<string, unknown>[] = authored.map(({ entityUid, doc, image }) => {
      const likes = doc.likes + (likesByDocument.get(`${entityUid}\u0000${doc.id}`) ?? 0)
      return { id: doc.id, entityUid, slug: doc.slug, title: doc.title, excerpt: doc.excerpt, url: doc.url, likes, createdAt: doc.createdAt, ...(image ? { imageUrl: image.url, imageAlt: image.altText } : {}) }
    })
    const totalLikes = items.reduce((total, item) => total + Number(item.likes ?? 0), 0)
    return c.json({ siteSlug: site.slug, handle, totalDocuments: items.length, totalLikes, items })
  })
  return router
}
