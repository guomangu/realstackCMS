import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { normalizeSiteTheme } from '../cms/pages/site-theme.js'

export function createCmsManifestRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/manifest.json', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const theme = normalizeSiteTheme(site.themeTokens, site.siteVariables)
    const pages = (await deps.pages.listBySite(site.id)).filter((page: any) => page.status === 'published')
      .map((page: any) => ({ slug: page.slug, path: page.path, title: page.title, pageKind: page.pageKind }))
    const schema = await deps.registry.getSchema(site.id) as any
    const raw = schema?.entityTypes ?? schema?.entities ?? schema?.schemas ?? []
    const entities = (Array.isArray(raw) ? raw : Object.values(raw)).map((entity: any) => ({ uid: entity.uid, displayName: entity.displayName, kind: entity.kind, pathPattern: entity.pathPattern }))
    const body = { version: 1, site: { slug: site.slug, name: site.name, defaultLocale: site.defaultLocale, locales: site.locales }, theme, navigation: [], pages, entities }
    const serialized = JSON.stringify(body)
    let hash = 2166136261
    for (let i = 0; i < serialized.length; i++) hash = Math.imul(hash ^ serialized.charCodeAt(i), 16777619)
    const etag = `W/"${(hash >>> 0).toString(16)}"`
    if (c.req.header('if-none-match') === etag) return c.body(null, 304, { ETag: etag })
    return c.json(body, 200, { ETag: etag })
  })
  return router
}
