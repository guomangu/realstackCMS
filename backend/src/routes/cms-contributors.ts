import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { collectAuthorHandles, slugifyHandle, summarizePublicDoc } from '../cms/documents/public-doc-summary.js'

export function createCmsContributorsRouter(deps: Pick<RenderRouterDeps, 'sites' | 'registry' | 'service'>): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/contributors', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const rawLimit = Number(c.req.query('limit') ?? 24)
    const limit = Math.max(1, Math.min(100, Math.trunc(Number.isFinite(rawLimit) ? rawLimit : 24)))
    const schema = await deps.registry.getSchema(site.id), contributors = new Map<string, { handle: string; displayName: string; postCount: number; wikiCount: number; totalLikes: number }>()
    for (const entity of schema.entityTypes.filter((item) => !item.uid.toLowerCase().includes('comment'))) {
      const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 100_000 })
      for (const raw of docs.items) {
        if (raw.status !== 'published') continue
        const doc = summarizePublicDoc(raw, entity), handles = collectAuthorHandles(doc.data)
        const data = doc.data, sources = [data.author, data.username, data.handle, ...(Array.isArray(data.contributors) ? data.contributors : typeof data.contributors === 'string' ? data.contributors.split(',') : [])]
        const display = new Map<string, string>()
        for (const value of sources) if (typeof value === 'string' && value.trim() && !display.has(value.trim().toLowerCase())) display.set(value.trim().toLowerCase(), value.trim())
        for (const rawHandle of new Set(handles)) {
          const displayName = display.get(rawHandle) ?? rawHandle, handle = slugifyHandle(displayName)
          if (handle.length < 2) continue
          const item = contributors.get(handle) ?? { handle, displayName, postCount: 0, wikiCount: 0, totalLikes: 0 }
          if (entity.uid.toLowerCase().includes('wiki')) item.wikiCount++
          else item.postCount++
          item.totalLikes += doc.likes; contributors.set(handle, item)
        }
      }
    }
    const items = [...contributors.values()].sort((a, b) => (b.totalLikes * 2 + b.postCount + b.wikiCount) - (a.totalLikes * 2 + a.postCount + a.wikiCount) || a.handle.localeCompare(b.handle)).slice(0, limit)
    return c.json({ siteSlug: site.slug, items })
  })
  return router
}
