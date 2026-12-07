import type { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'

export function registerCmsShareRoutes(app: Hono, deps: Pick<RenderRouterDeps, 'sites'>): void {
  app.get('/api/v1/render/:siteSlug/share-meta', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const requested = (c.req.query('path') ?? '/').replace(/[\u0000-\u001f\u007f]/g, '')
    const cleanPath = !requested || requested === '/' ? '/' : requested.startsWith('/') ? requested : `/${requested}`
    const sharePath = `/s/${site.slug}${cleanPath === '/' ? '' : cleanPath}`
    const canonicalUrl = site.domain ? `https://${site.domain}${cleanPath}` : sharePath
    return c.json({ siteSlug: site.slug, path: cleanPath, title: c.req.query('title') || site.name, canonicalUrl, sharePath, feedXmlUrl: `/api/v1/render/${site.slug}/feed.xml`, feedJsonUrl: `/api/v1/render/${site.slug}/feed.json`, manifestUrl: `/api/v1/render/${site.slug}/manifest.json`, summaryUrl: `/api/v1/render/${site.slug}/summary` })
  })
}
