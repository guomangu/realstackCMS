import type { Context } from 'hono'
import { hashKey, type TagCache } from '../cms/cache/tag-cache.js'
import { localePrefixPath, resolveRequestLocale, splitLocalePrefix } from '../cms/i18n/locale-service.js'
import { resolveChain } from '../cms/seo/redirect-service.js'
import { renderNotFoundHtml, renderPageHtml } from '../cms/pages/ssr-html.js'
import { resolvePath } from '../cms/pages/page-renderer.js'
import { sitePublicPath } from '../cms/pages/site-public-path.js'
import type { SsrRouterDeps } from './cms-ssr.js'

const HTML_HEADERS = { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=0, must-revalidate' }

export async function serveSsrPage(c: Context, deps: SsrRouterDeps, siteSlug: string, rawPath: string, hostname?: string, expectedSiteId?: string) {
  const site = await deps.sites.findBySlug(siteSlug)
  if (!site || site.status !== 'published' || (expectedSiteId && site.id !== expectedSiteId)) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
  const { locale: prefixLocale, restPath } = splitLocalePrefix(site, rawPath)
  const locale = resolveRequestLocale(site, prefixLocale)
  const effectivePath = prefixLocale ? restPath : rawPath
  const loc = (target: string) => sitePublicPath(siteSlug, prefixLocale ? localePrefixPath(locale, target) : target, !!hostname)
  if (deps.redirects) {
    const resolved = await resolveChain(deps.redirects, site.id, effectivePath)
    if (resolved) {
      if (resolved.statusCode === 410) return c.body('Gone', 410)
      return c.body(null, resolved.statusCode as never, { Location: loc(resolved.target) })
    }
  }
  const key = hashKey('ssr-html', site.id, locale, effectivePath, hostname ?? 'legacy')
  const cached = deps.tagCache ? await deps.tagCache.get<{ html: string; etag: string; status: number }>(key) : null
  if (cached) {
    if (c.req.header('if-none-match') === cached.etag) return c.body(null, 304, HTML_HEADERS)
    return c.body(cached.html, cached.status as never, { ...HTML_HEADERS, etag: cached.etag })
  }
  const rendered = await resolvePath(deps, siteSlug, effectivePath, locale)
  if (!('redirect' in rendered) && rendered.site.id !== site.id) return c.json({ error: 'SITE_NOT_FOUND' }, 404)
  if ('redirect' in rendered) return c.body(null, rendered.redirect.httpCode as never, { Location: loc(rendered.redirect.targetPath) })
  const status = rendered.page ? 200 : 404
  const payload = { site: site.slug, path: effectivePath, locale, page: rendered.page, entity: rendered.entity, viewsData: rendered.viewsData }
  const html = rendered.page
    ? renderPageHtml({ rendered, locale, payload, appScripts: deps.appScripts, publicHostname: hostname })
    : renderNotFoundHtml(rendered, locale, hostname)
  const etag = hostname ? '"' + hashKey('ssr-etag', rendered.etag, hostname).slice(-40) + '"' : rendered.etag
  if (deps.tagCache) await deps.tagCache.set(key, { html, etag, status }, {
    ttlSec: deps.cacheTtlSec ?? 300,
    tags: ['site:' + site.id, ...(rendered.page ? ['page:' + rendered.page.id] : []), ...(rendered.entity ? ['doc:' + rendered.entity.id] : [])],
  })
  if (c.req.header('if-none-match') === etag) return c.body(null, 304, HTML_HEADERS)
  return c.body(html, status as never, { ...HTML_HEADERS, etag })
}
