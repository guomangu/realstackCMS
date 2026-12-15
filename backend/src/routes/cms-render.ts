import { Hono } from 'hono'
import { z } from 'zod'
import type { Authorizer } from '../cms/auth/authorizer.js'
import { assertPreviewAllowed, assertPreviewToken } from '../cms/render/preview-gate.js'
import { executePublicView } from '../cms/views/public-view-executor.js'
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
import type { TaxonomyStore } from '../cms/canvas/taxonomy-store.js'
import type { SocialInteractionStore } from '../cms/social-interactions/social-interaction-store.js'
import { mountCommunityRenderRouters } from './cms-render-community.js'
import { generatePublicAiManifest } from '../cms/ai/ai-public-manifest.js'
import { hydratePublicMedia, isExpiredStory } from '../cms/documents/public-media-hydration.js'
export interface RenderRouterDeps extends RenderDeps { service: ReturnType<typeof createDocumentService>; redirects?: RedirectStore; previewToken?: string; authorizer?: Authorizer; taxonomies?: TaxonomyStore; socialInteractions?: SocialInteractionStore }
const ExecuteBodySchema = z.object({ filters: z.record(z.string(), z.unknown()).optional(), sort: z.union([z.string(), z.array(z.string())]).optional(), limit: z.number().int().min(1).max(100_000).optional(), offset: z.number().int().min(0).optional(), cursor: z.string().max(200).optional(), near: z.object({ lat: z.number().min(-90).max(90), lng: z.number().min(-180).max(180), radiusKm: z.number().min(0.1).max(500) }).optional() })
/** API public de résolution, vues et sitemap. */
export function createRenderRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.use('/api/v1/render/:siteSlug/*', async (c, next) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    await next()
  })
  mountCommunityRenderRouters(router, deps)
  router.get('/api/v1/render/:siteSlug/llms.txt', async c => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const pages = await deps.pages.listBySite(site.id), schema = await deps.registry.getSchema(site.id)
    const result = generatePublicAiManifest({ site, pages, entities: schema.entityTypes })
    return c.text(result?.llmsTxt ?? '', 200, { 'content-type': 'text/plain; charset=utf-8' })
  })
  router.get('/api/v1/render/:siteSlug/ai-manifest.json', async c => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const pages = await deps.pages.listBySite(site.id), schema = await deps.registry.getSchema(site.id)
    return c.json(generatePublicAiManifest({ site, pages, entities: schema.entityTypes })?.aiManifest ?? {})
  })
  router.get('/api/v1/render/:siteSlug/resolve', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug')); if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const releaseId = c.req.query('releaseId'), sourceMap = c.req.query('target') === 'expo' && c.req.query('sourceMap') === '1'
    if (releaseId) assertPreviewToken(c, deps.previewToken)
    if (sourceMap) await assertPreviewAllowed(c, deps.authorizer, deps.previewToken)
    if (releaseId || sourceMap) c.header('Cache-Control', 'no-store')
    const rawPath = c.req.query('path') ?? '/', { locale: prefixLocale, restPath } = splitLocalePrefix(site, rawPath)
    const locale = resolveRequestLocale(site, c.req.query('locale') ?? prefixLocale), path = prefixLocale ? restPath : rawPath
    const redirect = deps.redirects ? await resolveChain(deps.redirects, site.id, path) : null
    if (redirect) { if (redirect.statusCode === 410) return c.body('Gone', 410); return c.json({ redirect: { targetPath: redirect.target, httpCode: redirect.statusCode }, etag: '' }, redirect.statusCode as never, { Location: redirect.target }) }
    const result = await resolvePath(deps, c.req.param('siteSlug'), path, locale, releaseId ?? undefined), siteTheme = normalizeSiteTheme(site.themeTokens, site.siteVariables)
    const siteVariables = { ...(site.siteVariables ?? {}), ...siteTheme.variables.customVars }, resolved = interpolateSiteVars(result, siteVariables)
    if (c.req.query('target') === 'expo') {
      if ('redirect' in result) return c.json(result, result.redirect.httpCode as never, { Location: result.redirect.targetPath })
      const platforms = (c.req.query('platforms') ?? 'ios,android').split(',').map((p) => p.trim()).filter(Boolean)
      return c.json(interpolateSiteVars(toSdui(result, platforms, { sourceMap }), siteVariables), 200, { ETag: result.etag })
    }
    if ('redirect' in result) return c.json(result, result.redirect.httpCode as never, { Location: result.redirect.targetPath })
    if (!releaseId && c.req.header('if-none-match') === result.etag) return c.body(null, 304)
    return c.json({ ...resolved, siteTheme, siteVariables }, 200, { ETag: result.etag })
  })
  router.post('/api/v1/render/:siteSlug/views/:viewUid/execute', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug')); if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const view = await deps.views.findByUid(site.id, c.req.param('viewUid')); if (!view) throw new ApiError(404, 'VIEW_NOT_FOUND', 'Vue introuvable.')
    const params = ExecuteBodySchema.parse(await c.req.json().catch(() => ({})))
    const result = await executePublicView(view, params, deps.service.documents(site.id, view.entityUid))
    const items = result.items.filter((item) => view.entityUid !== 'story' || !isExpiredStory(item, Date.now(), view.entityUid))
    return c.json({ ...result, items: await Promise.all(items.map((item) => hydratePublicMedia(item, site.id, deps.media, view.entityUid))) })
  })
  router.get('/api/v1/render/:siteSlug/sitemap.xml', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug')); if (!site || site.status !== 'published') throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const pages = await deps.pages.listBySite(site.id), base = site.domain ? `https://${site.domain}` : '', locales = site.locales.length ? site.locales : [site.defaultLocale]
    const xml = buildSitemap(site, pages, await sitemapEntityPaths({ siteId: site.id, registry: deps.registry, service: deps.service }), (path) => locales.map((locale) => ({ locale, href: `${base}${localePrefixPath(locale, path)}` })))
    return c.body(xml, 200, { 'content-type': 'application/xml; charset=utf-8' })
  })
  return router
}
