import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'

export function createCmsCommunityStatsRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/community-stats', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const schema = await deps.registry.getSchema(site.id) as any
    const entityTypes = schema?.entityTypes ?? schema?.entities ?? []
    let publishedPosts = 0, publishedWikiPages = 0, publishedComments = 0, totalLikes = 0
    const contributors = new Set<string>()
    for (const entity of entityTypes) {
      const result = await (deps.service.documents(site.id, entity.uid) as any).findMany({ status: 'published', limit: 100_000 })
      const documents = Array.isArray(result) ? result : result.items ?? []
      for (const raw of documents) {
        let doc: any
        try { doc = (redactPublicDocument as any)(raw, entity) }
        catch { const data = (raw as any).data ?? {}; doc = { status: (raw as any).status, data: Object.fromEntries(['likes', 'author', 'username', 'handle', 'contributors'].map((key) => [key, data[key]])) } }
        if (doc.status !== 'published') continue
        if (entity.uid.toLowerCase().includes('wiki')) publishedWikiPages++
        else if (entity.uid.toLowerCase().includes('comment')) publishedComments++
        else publishedPosts++
        const data = doc.data ?? {}
        const likes = Number(data.likes)
        if (Number.isFinite(likes) && likes > 0) totalLikes += likes
        const values = [data.author, data.username, data.handle, ...(Array.isArray(data.contributors) ? data.contributors : [data.contributors])]
        for (const value of values) if (typeof value === 'string') for (const name of value.split(',')) {
          const normalized = name.trim().toLowerCase()
          if (normalized) contributors.add(normalized)
        }
      }
    }
    return c.json({ siteSlug: site.slug, publishedPosts, publishedWikiPages, publishedComments, totalLikes, contributorsCount: contributors.size })
  })
  return router
}
