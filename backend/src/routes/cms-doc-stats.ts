import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { summarizePublicDoc } from '../cms/documents/public-doc-summary.js'

const text = (value: any): string => typeof value === 'string' ? value : Array.isArray(value) ? value.map(text).join(' ') : value && typeof value === 'object' ? typeof value.text === 'string' ? value.text : text(value.nodes ?? value.content ?? value.children ?? '') : ''
export function createCmsDocStatsRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/doc-stats/:entityUid/:slug', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entityUid = c.req.param('entityUid'), schema = await deps.registry.getSchema(site.id), entity = schema.entityTypes.find((item) => item.uid === entityUid)
    if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Type de contenu introuvable.')
    const result = await deps.service.documents(site.id, entityUid).findMany({ status: 'published', limit: 100_000 })
    const raw = result.items.find((item) => item.status === 'published' && item.slug?.toLowerCase() === c.req.param('slug').toLowerCase())
    if (!raw) throw new ApiError(404, 'DOC_NOT_FOUND', 'Document introuvable.')
    const doc = summarizePublicDoc(raw, entity), data = doc.data, body = text(data.body ?? data.content ?? data.markdown ?? data.summary ?? data.text)
    const wordCount = body.trim() ? body.trim().split(/\s+/).filter(Boolean).length : 0
    let commentsCount = 0
    for (const commentEntity of schema.entityTypes.filter((item) => item.uid.toLowerCase().includes('comment'))) {
      const comments = await deps.service.documents(site.id, commentEntity.uid).findMany({ status: 'published', limit: 100_000 })
      commentsCount += comments.items.filter((item) => item.status === 'published').map((item) => summarizePublicDoc(item, commentEntity).data)
        .filter((comment) => (comment.postSlug ?? comment['post-slug']) === doc.slug || comment.postId === doc.id || comment.documentId === doc.id || comment.targetDocumentId === doc.id).length
    }
    return c.json({ siteSlug: site.slug, entityUid, slug: doc.slug, title: doc.title, wordCount, readingMinutes: wordCount ? Math.max(1, Math.ceil(wordCount / 200)) : 0, likes: doc.likes, commentsCount })
  })
  return router
}
