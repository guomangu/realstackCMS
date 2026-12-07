import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { summarizePublicDoc } from '../cms/documents/public-doc-summary.js'

export function createCmsNeighborsRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/neighbors/:entityUid/:slug', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const entityUid = c.req.param('entityUid'), schema = await deps.registry.getSchema(site.id)
    const entity = schema.entityTypes.find((item) => item.uid === entityUid)
    if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Type de contenu introuvable.')
    const result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
    const items = result.items.filter((raw) => raw.status === 'published').map((raw) => summarizePublicDoc(raw, entity))
    items.sort((a, b) => {
      const ao = Number(a.data.order), bo = Number(b.data.order), orderA = Number.isFinite(ao) ? ao : Infinity, orderB = Number.isFinite(bo) ? bo : Infinity
      return orderA - orderB || String(a.createdAt ?? '').localeCompare(String(b.createdAt ?? '')) || String(a.slug).localeCompare(String(b.slug))
    })
    const slug = c.req.param('slug').toLowerCase(), index = items.findIndex((item) => String(item.slug).toLowerCase() === slug)
    if (index < 0) throw new ApiError(404, 'DOC_NOT_FOUND', 'Document introuvable.')
    const link = (item: typeof items[number] | undefined) => item ? { id: item.id, slug: item.slug, title: item.title, url: item.url } : null
    const current = items[index]
    return c.json({ siteSlug: site.slug, entityUid: entity.uid, slug: current.slug, prev: link(items[index - 1]), next: link(items[index + 1]) })
  })
  return router
}
