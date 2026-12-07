import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { normalizeSiteTheme, contrastRatio } from '../cms/pages/site-theme.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'
import { collectAuthorHandles, positiveNumber, slugifyHandle } from '../cms/documents/public-doc-summary.js'
import { mergeHashtags } from '../cms/events/tag-extractor.js'

export function createCmsSummaryRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/summary', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const theme = normalizeSiteTheme(site.themeTokens, site.siteVariables), ratio = contrastRatio(theme.colors.text, theme.colors.background)
    const schema = await deps.registry.getSchema(site.id), tags = new Map<string, number>(), contributors = new Map<string, any>()
    const stats = { publishedPosts: 0, publishedWikiPages: 0, publishedComments: 0, totalLikes: 0, contributorsCount: 0 }
    for (const entity of schema.entityTypes) {
      const result = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of result.items) {
        if (raw.status !== 'published') continue
        const doc = redactPublicDocument(raw, entity), data = doc.data
        if (entity.uid.toLowerCase().includes('wiki')) stats.publishedWikiPages++
        else if (entity.uid.toLowerCase().includes('comment')) stats.publishedComments++
        else stats.publishedPosts++
        const likes = positiveNumber(data.likes); stats.totalLikes += likes
        for (const tag of new Set(mergeHashtags(data))) tags.set(tag, (tags.get(tag) ?? 0) + 1)
        const sources = [data.author, data.username, data.handle, ...(Array.isArray(data.contributors) ? data.contributors : typeof data.contributors === 'string' ? data.contributors.split(',') : [])]
        const display = new Map<string, string>()
        for (const value of sources) if (typeof value === 'string' && value.trim()) { const key = slugifyHandle(value); if (key && !display.has(key)) display.set(key, value.trim()) }
        for (const key of new Set(collectAuthorHandles(data).map(slugifyHandle).filter((value) => value.length >= 2))) {
          const item = contributors.get(key) ?? { handle: key, displayName: display.get(key) ?? key, postCount: 0, wikiCount: 0, totalLikes: 0 }
          if (entity.uid.toLowerCase().includes('wiki')) item.wikiCount++; else item.postCount++
          item.totalLikes += likes; contributors.set(key, item)
        }
      }
    }
    stats.contributorsCount = contributors.size
    const topTags = [...tags].map(([tag, count]) => ({ tag, count })).sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag)).slice(0, 5)
    const topContributors = [...contributors.values()].sort((a, b) => (b.totalLikes * 2 + b.postCount + b.wikiCount) - (a.totalLikes * 2 + a.postCount + a.wikiCount) || a.handle.localeCompare(b.handle)).slice(0, 5)
    return c.json({ site: { slug: site.slug, name: site.name, defaultLocale: site.defaultLocale, locales: site.locales }, theme, contrastRatio: ratio, stats, topTags, topContributors })
  })
  return router
}
