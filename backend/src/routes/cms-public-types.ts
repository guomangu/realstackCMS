import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'

export function createCmsPublicTypesRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/types', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id)
    const items = schema.entityTypes.map(({ uid, displayName, kind, pathPattern }) => ({ uid, displayName, kind, pathPattern }))
    return c.json({ siteSlug: site.slug, items })
  })
  return router
}
