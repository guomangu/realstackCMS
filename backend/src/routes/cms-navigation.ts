import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'

export function createCmsNavigationRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/navigation', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const pages = (await deps.pages.listBySite(site.id)).filter((page: any) => page.status === 'published' && typeof page.path === 'string' && page.path.startsWith('/') && page.pageKind !== 'template')
      .sort((a: any, b: any) => (a.path === '/' ? -1 : b.path === '/' ? 1 : a.path.localeCompare(b.path)))
      .slice(0, 30).map((page: any) => ({ slug: page.slug, label: page.title || page.slug, path: page.path, href: `/s/${site.slug}${page.path === '/' ? '' : page.path}`, pageKind: page.pageKind }))
    return c.json({ siteSlug: site.slug, siteName: site.name, items: pages })
  })
  return router
}
