import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { assertPreviewAllowed } from '../cms/render/preview-gate.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { SchemaRegistry } from '../cms/registry/schema-registry.js'
import type { CardStore } from '../cms/cards/card-repo.js'
import type { ViewStore } from '../cms/views/view-repo.js'
import { executeView } from '../cms/views/view-executor.js'
import type { AliasStore, PageStore } from '../cms/pages/page-repo.js'
import { resolvePath, type RenderDeps } from '../cms/pages/page-renderer.js'
import { buildSitemap } from '../cms/pages/sitemap-builder.js'
import type { createDocumentService } from '../cms/documents/document-service.js'
import { ApiError } from '../lib/errors.js'
import { toSdui } from '../cms/expo/sdui-serializer.js'
import { localePrefixPath, resolveRequestLocale, splitLocalePrefix } from '../cms/i18n/locale-service.js'
import { resolveChain } from '../cms/seo/redirect-service.js'
import type { RedirectStore } from '../cms/seo/redirect-store.js'
import { sitemapEntityPaths } from '../cms/pages/sitemap-entities.js'
import { interpolateSiteVars, normalizeSiteTheme } from '../cms/pages/site-theme.js'
import { createWikiTocRouter } from './cms-wiki-toc.js'; import { createWikiHistoryRouter } from './cms-wiki-history.js'
import { createCmsRenderSearchRouter } from './cms-render-search.js'
import type { TaxonomyStore } from '../cms/canvas/taxonomy-store.js'; import { createCmsAuthorsRouter } from './cms-authors.js'; import { createWikiBacklinksRouter } from './cms-wiki-backlinks.js'; import { createCmsManifestRouter } from './cms-manifest.js'; import { createCmsCommunityStatsRouter } from './cms-community-stats.js'; import { createCmsTrendingRouter } from './cms-trending.js'; import { createCmsContributorsRouter } from './cms-contributors.js'; import { createCmsTagsRouter } from './cms-tags.js'; import { createCmsNeighborsRouter } from './cms-neighbors.js'; import { createCmsActivityRouter } from './cms-activity.js'; import { createCmsCommentsThreadRouter } from './cms-comments-thread.js'; import { createCmsSummaryRouter } from './cms-summary.js'; import { createCmsMarkdownRouter } from './cms-markdown.js'; import { registerCmsShareRoutes } from './cms-share.js'; import { createCmsNavigationRouter } from './cms-navigation.js'; import { createCmsDocStatsRouter } from './cms-doc-stats.js'
export interface RenderRouterDeps extends RenderDeps { service: ReturnType<typeof createDocumentService>; redirects?: RedirectStore; previewToken?: string; authorizer?: Authorizer; taxonomies?: TaxonomyStore }
const ExecuteBodySchema = z.object({
  filters: z.record(z.string(), z.unknown()).optional(),
  sort: z.union([z.string(), z.array(z.string())]).optional(),
  limit: z.number().int().min(1).max(100_000).optional(),
  offset: z.number().int().min(0).optional(),
  cursor: z.string().max(200).optional(),
  near: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), radiusKm: z.number().min(0.1).max(500) }).optional(),
})
/** API de rendu public : resolve, ex\u00e9cution de vues, sitemap (ETag/304). */
export function createRenderRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono(); registerCmsShareRoutes(router, deps); router.route('/', createCmsNavigationRouter(deps)); router.route('/', createCmsRenderSearchRouter(deps))
  const auth = deps.authorizer ?? allowAllAuthorizer
  router.route('/', createWikiTocRouter(deps))
  router.route('/', createWikiHistoryRouter(deps))
  router.route('/', createWikiBacklinksRouter(deps))
  router.route('/', createCmsAuthorsRouter(deps))
  router.route('/', createCmsManifestRouter(deps)); router.route('/', createCmsCommunityStatsRouter(deps)); router.route('/', createCmsTrendingRouter(deps)); router.route('/', createCmsContributorsRouter(deps)); router.route('/', createCmsTagsRouter(deps)); router.route('/', createCmsNeighborsRouter(deps)); router.route('/', createCmsActivityRouter(deps)); router.route('/', createCmsCommentsThreadRouter(deps)); router.route('/', createCmsSummaryRouter(deps)); router.route('/', createCmsMarkdownRouter(deps)); router.route('/', createCmsDocStatsRouter(deps))
  router.get('/api/v1/render/:siteSlug/resolve', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const rawPath = c.req.query('path') ?? '/'
    const { locale: prefixLocale, restPath } = splitLocalePrefix(site, rawPath)
    const locale = resolveRequestLocale(site, c.req.query('locale') ?? prefixLocale)
    const effectivePath = prefixLocale ? restPath : rawPath
    const redirect = deps.redirects ? await resolveChain(deps.redirects, site.id, effectivePath) : null
    if (redirect) {
      if (redirect.statusCode === 410) return c.body('Gone', 410)
      return c.json({ redirect: { targetPath: redirect.target, httpCode: redirect.statusCode }, etag: '' }, redirect.statusCode as never, { Location: redirect.target })
    }
    const releaseId = c.req.query('releaseId')
    if (releaseId && deps.previewToken && c.req.header('x-preview-token') !== deps.previewToken) {
      throw new ApiError(401, 'PREVIEW_TOKEN_REQUIRED', 'Token de preview requis pour releaseId.')
    }
    const result = await resolvePath(deps, c.req.param('siteSlug'), effectivePath, locale, releaseId ?? undefined)
    const siteTheme = normalizeSiteTheme(site.themeTokens, site.siteVariables)
    const siteVariables = { ...(site.siteVariables ?? {}), ...siteTheme.variables.customVars }
    const resolved = interpolateSiteVars(result, siteVariables)
    if (c.req.query('target') === 'expo') {
      if ('redirect' in result) return c.json(result, result.redirect.httpCode as never, { Location: result.redirect.targetPath })
      const platforms = (c.req.query('platforms') ?? 'ios,android').split(',').map((p) => p.trim()).filter(Boolean)
      // Visual editing (D10) : sourceMap exige un token de preview OU une session/bearer content:read valide.
      let sourceMap = false
      if (c.req.query('sourceMap') === '1') {
        await assertPreviewAllowed(c, auth, deps.previewToken)
        sourceMap = true
      }
      return c.json(interpolateSiteVars(toSdui(result, platforms, { sourceMap }), siteVariables), 200, { ETag: result.etag })
    }
    if ('redirect' in result) {
      return c.json(result, result.redirect.httpCode as never, { Location: result.redirect.targetPath })
    }
    if (c.req.header('if-none-match') === result.etag) {
      return c.body(null, 304)
    }
    return c.json({ ...resolved, siteTheme, siteVariables }, 200, { ETag: result.etag })
  })
  router.post('/api/v1/render/:siteSlug/views/:viewUid/execute', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const view = await deps.views.findByUid(site.id, c.req.param('viewUid'))
    if (!view) throw new ApiError(404, 'VIEW_NOT_FOUND', 'Vue introuvable.')
    const params = ExecuteBodySchema.parse(await c.req.json().catch(() => ({})))
    const page = await executeView(view, params, deps.service.documents(site.id, view.entityUid))
    return c.json(page)
  })
  router.get('/api/v1/render/:siteSlug/sitemap.xml', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const pages = await deps.pages.listBySite(site.id)
    const base = site.domain ? `https://${site.domain}` : ''
    const locales = site.locales.length > 0 ? site.locales : [site.defaultLocale]
    const xml = buildSitemap(site, pages, await sitemapEntityPaths({siteId:site.id,registry:deps.registry,service:deps.service}), (path) => locales.map((l) => ({ locale: l, href: `${base}${localePrefixPath(l, path)}` })))
    return c.body(xml, 200, { 'content-type': 'application/xml; charset=utf-8' })
  })
  return router
}
