import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { summarizePublicDoc } from '../cms/documents/public-doc-summary.js'

export function createCmsTrendingRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/trending', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id), requested = c.req.query('entity')
    const entities = schema.entityTypes.filter((entity) => requested ? entity.uid === requested : !entity.uid.toLowerCase().includes('comment'))
    if (requested && !entities.length) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Type de contenu introuvable.')
    const limit = Math.max(1, Math.min(50, Number(c.req.query('limit') ?? 10) || 10))
    const items: any[] = []
    for (const entity of entities) {
      const result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of result.items) {
        if (raw.status !== 'published') continue
        const summary = summarizePublicDoc(raw, entity)
        items.push({ id: summary.id, entityUid: entity.uid, slug: summary.slug, title: summary.title, excerpt: summary.excerpt, url: summary.url, likes: summary.likes, pinned: summary.pinned, author: summary.author, createdAt: summary.createdAt })
      }
    }
    items.sort((a, b) => ((b.pinned ? 1_000_000_000 : 0) + b.likes * 2) - ((a.pinned ? 1_000_000_000 : 0) + a.likes * 2) || Date.parse(b.createdAt ?? '') - Date.parse(a.createdAt ?? ''))
    return c.json({ siteSlug: site.slug, items: items.slice(0, limit) })
  })
  return router
}
