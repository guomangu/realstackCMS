import type { SiteDef } from '../registry/registry.types.js'
import type { Page } from './page-repo.js'
import { normalizePath } from './route-matcher.js'

function escapeXml(value: string): string {
  return value.replace(/[<>&'"]/g, (c) => ({ '<': '&lt;', '>': '&gt;', '&': '&amp;', "'": '&apos;', '"': '&quot;' })[c]!)
}

export interface SitemapEntry {
  path: string
  lastmod?: string
}

/** G\u00e9n\u00e8re le XML Sitemap des pages publi\u00e9es (+ chemins fournis, ex. d\u00e9tails d'entit\u00e9s). */
export function buildSitemap(site: SiteDef, pages: Page[], extraPaths: SitemapEntry[] = []): string {
  const base = site.domain ? `https://${site.domain}` : ''
  const entries: SitemapEntry[] = [
    ...pages.filter((p) => p.status === 'published').map((p) => ({ path: normalizePath(p.path) })),
    ...extraPaths,
  ]
  const seen = new Set<string>()
  const lines = entries
    .filter((e) => !e.path.includes(':') && !seen.has(e.path) && seen.add(e.path))
    .map((e) => `  <url><loc>${escapeXml(`${base}${e.path}`)}</loc>${e.lastmod ? `<lastmod>${escapeXml(e.lastmod)}</lastmod>` : ''}</url>`)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${lines.join('\n')}\n</urlset>\n`
}
