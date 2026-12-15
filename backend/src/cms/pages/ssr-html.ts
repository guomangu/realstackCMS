import { sitePublicPath } from './site-public-path.js'
import type { RenderedPage } from './page-renderer.js'
import { buildSeoMeta, type SeoMeta } from '../seo/seo-meta.js'
import { renderCanvasNodes, renderGlobalRegions } from './ssr-canvas-html.js'
import { buildSiteThemeCss, interpolateSiteVars, normalizeSiteTheme, renderSiteBackdrop } from './site-theme.js'

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)
}

export interface SsrInput {
  rendered: RenderedPage
  locale: string
  payload: unknown
  publicHostname?: string
  appScripts?: string[]
}

/** Corps sémantique : titre de page, champs texte de l'entité, sections des vues (ISR/SEO). */
function renderBodyHtml(rendered: RenderedPage, domainRoot: boolean): string {
  const navItems = (Array.isArray(rendered.site.navigation) ? rendered.site.navigation : [])
    .filter((v): v is { label: string; path: string } => typeof v === 'object' && v !== null && 'label' in v && 'path' in v)
    .map((v) => ({ label: String(v.label), path: String(v.path) }))
  const parts = [renderGlobalRegions(rendered.globalRegions, rendered.site.slug, ['header', 'announcement'], domainRoot), '<main>']
  if (rendered.breadcrumbs?.length) parts.push(`<nav aria-label="Fil d'Ariane">${rendered.breadcrumbs.map((b) => `<a href="${escapeHtml(sitePublicPath(rendered.site.slug, b.path, domainRoot))}">${escapeHtml(b.label)}</a>`).join('')}</nav>`)
  if (navItems.length) {
    parts.unshift(
      `<nav>${navItems
        .map((item) => `<a href="${escapeHtml(sitePublicPath(rendered.site.slug, item.path, domainRoot))}">${escapeHtml(item.label)}</a>`)
        .join('')}</nav>`
    )
  }
  if (rendered.page) parts.push(`<h1>${escapeHtml(rendered.page.title)}</h1>`)
  if (rendered.resolvedTree?.length) parts.push(renderCanvasNodes(rendered.resolvedTree, rendered.site.slug, domainRoot))
  if (rendered.entity) {
    const imageUrl = rendered.entity.data.imageUrl ?? rendered.entity.data.mediaUrl
    if (typeof imageUrl === 'string' && /^(https?:\/\/|\/api\/v1\/media\/)[^\s"'<>]+$/i.test(imageUrl) && !imageUrl.includes('..')) {
      const alt = String(rendered.entity.data.imageAlt ?? rendered.entity.data.caption ?? rendered.entity.data.title ?? '')
      parts.push(`<figure><img src="${escapeHtml(imageUrl)}" alt="${escapeHtml(alt)}" loading="lazy"/></figure>`)
    }
    for (const [key, value] of Object.entries(rendered.entity.data ?? {})) {
      if (!['media', 'mediaUrl', 'imageUrl', 'imageAlt'].includes(key) && typeof value === 'string' && value.trim()) parts.push(`<p data-field="${escapeHtml(key)}">${escapeHtml(value)}</p>`)
    }
  }
  for (const [viewUid, viewPage] of Object.entries(rendered.viewsData ?? {})) {
    parts.push(`<section data-view="${escapeHtml(viewUid)}"><ul>`)
    for (const item of viewPage.items.slice(0, 50)) {
      const label = Object.values(item.data ?? {}).find((v) => typeof v === 'string') ?? item.slug ?? item.id
      parts.push(`<li>${escapeHtml(String(label))}</li>`)
    }
    parts.push('</ul></section>')
  }
  parts.push('</main>', renderGlobalRegions(rendered.globalRegions, rendered.site.slug, ['sidebar', 'footer'], domainRoot))
  return parts.join('\n')
}

/** HTML complet SSR : head SEO (title, canonical, OG, Twitter, hreflang, JSON-LD) + body + payload `__rs-data`. */
export function renderPageHtml(input: SsrInput): string {
  const { locale, appScripts = [] } = input
  const theme = normalizeSiteTheme(input.rendered.site.themeTokens, input.rendered.site.siteVariables)
  const siteVariables = input.rendered.site.siteVariables ?? {}
  const rendered = interpolateSiteVars(input.rendered, { ...siteVariables, ...theme.variables.customVars })
  const interpolatedPayload = interpolateSiteVars(input.payload, { ...siteVariables, ...theme.variables.customVars })
  const payload = { ...(interpolatedPayload && typeof interpolatedPayload === 'object' ? interpolatedPayload as Record<string, unknown> : { data: interpolatedPayload }), siteTheme: theme, siteVariables }
  const site = rendered.site
  const meta: SeoMeta = buildSeoMeta({
    path: rendered.path,
    locale,
    unprefixedDefault: !!input.publicHostname,
    site: { domain: input.publicHostname ?? site.domain, defaultLocale: site.defaultLocale, locales: site.locales, slug: site.slug },
    page: rendered.page ? { title: rendered.page.title, seo: rendered.page.seo } : null,
    doc: rendered.entity ? { slug: rendered.entity.slug, entityUid: rendered.entity.entityUid, data: rendered.entity.data } : null,
  })
  const head = [
    `<title>${escapeHtml(meta.title)}</title>`,
    `<meta name="description" content="${escapeHtml(meta.description)}"/>`,
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}"/>`,
    `<link rel="alternate" type="application/rss+xml" href="/api/v1/render/${escapeHtml(site.slug)}/feed.xml"/>`,
    `<link rel="alternate" type="application/feed+json" href="/api/v1/render/${escapeHtml(site.slug)}/feed.json"/>`,
    ...Object.entries(meta.og).map(([k, v]) => `<meta property="${k}" content="${escapeHtml(v)}"/>`),
    ...Object.entries(meta.twitter).map(([k, v]) => `<meta name="${k}" content="${escapeHtml(v)}"/>`),
    ...meta.hreflang.map((l) => `<link rel="alternate" hreflang="${escapeHtml(l.locale)}" href="${escapeHtml(l.href)}"/>`),
    `<script type="application/ld+json">${JSON.stringify(meta.jsonLd).replace(/</g, '\\u003c')}</script>`,
    `<style>${buildSiteThemeCss(theme)}</style>`,
  ].join('\n')
  const scripts = [
    ...appScripts.map((src) => `<script type="module" src="${escapeHtml(src)}"></script>`),
    `<script id="__rs-data" type="application/json">${JSON.stringify(payload).replace(/</g, '\\u003c')}</script>`,
  ].join('\n')
  return `<!doctype html>\n<html lang="${escapeHtml(locale)}" data-theme-mode="${theme.mode}">\n<head>\n<meta charset="utf-8"/>\n<meta name="viewport" content="width=device-width, initial-scale=1"/>\n${head}\n</head>\n<body>${renderSiteBackdrop(theme)}\n${renderBodyHtml(rendered, !!input.publicHostname)}\n${scripts}\n</body>\n</html>\n`
}

/** Page 404 SSR (SEO-propre : title 404 + payload). */
export function renderNotFoundHtml(rendered: RenderedPage, locale: string, publicHostname?: string): string {
  const notFound = { ...rendered, entity: null, page: { ...(rendered.page ?? {}), title: `404 — ${rendered.path}`, seo: {} } as RenderedPage['page'] }
  return renderPageHtml({ rendered: notFound, locale, publicHostname, payload: { path: rendered.path, notFound: true } })
}
