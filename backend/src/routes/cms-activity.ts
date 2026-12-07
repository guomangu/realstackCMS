import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { summarizePublicDoc } from '../cms/documents/public-doc-summary.js'

export function createCmsActivityRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/activity', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const wantedKind = c.req.query('kind')
    if (wantedKind && !['post', 'wiki', 'comment'].includes(wantedKind)) throw new ApiError(400, 'INVALID_KIND', 'Type d’activité invalide.')
    const value = Number(c.req.query('limit') ?? 20), limit = Math.max(1, Math.min(100, Math.trunc(Number.isFinite(value) ? value : 20)))
    const schema = await deps.registry.getSchema(site.id), items: any[] = []
    for (const entity of schema.entityTypes) {
      const kind = entity.uid.toLowerCase().includes('wiki') ? 'wiki' : entity.uid.toLowerCase().includes('comment') ? 'comment' : 'post'
      if (wantedKind && kind !== wantedKind) continue
      const result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of result.items) {
        if (raw.status !== 'published') continue
        const doc = summarizePublicDoc(raw, entity)
        items.push({ id: doc.id, entityUid: entity.uid, kind, slug: doc.slug, title: doc.title, excerpt: doc.excerpt, author: doc.author, url: doc.url, likes: doc.likes, createdAt: doc.createdAt })
      }
    }
    items.sort((a, b) => String(b.createdAt ?? '').localeCompare(String(a.createdAt ?? '')))
    return c.json({ siteSlug: site.slug, items: items.slice(0, limit) })
  })
  return router
}
