import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'
import { mergeHashtags } from '../cms/events/tag-extractor.js'

export function createCmsTagsRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/tags', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const value = Number(c.req.query('limit') ?? 30), limit = Math.max(1, Math.min(100, Math.trunc(Number.isFinite(value) ? value : 30)))
    const counts = new Map<string, number>(), schema = await deps.registry.getSchema(site.id)
    for (const entity of schema.entityTypes.filter((item) => !item.uid.toLowerCase().includes('comment'))) {
      const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of docs.items) {
        if (raw.status !== 'published') continue
        const doc = redactPublicDocument(raw, entity)
        for (const tag of new Set(mergeHashtags(doc.data))) counts.set(tag, (counts.get(tag) ?? 0) + 1)
      }
    }
    const items = [...counts].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, limit)
    return c.json({ siteSlug: site.slug, items })
  })
  return router
}
