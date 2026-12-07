import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'
import type { SiteDef } from '../cms/registry/registry.types.js'
import { mergeHashtags } from '../cms/events/tag-extractor.js'
type SearchDeps = Pick<RenderRouterDeps, 'registry' | 'service'>
type Sort = 'relevance' | 'recent' | 'likes'
const SEARCH_COMPARATORS: Record<Sort, (a: any, b: any) => number> = {
  relevance: (a, b) => b.score - a.score || a.title.localeCompare(b.title),
  recent: (a, b) => b.updatedAt.localeCompare(a.updatedAt) || b.score - a.score || a.title.localeCompare(b.title),
  likes: (a, b) => b.likes - a.likes || b.score - a.score || a.title.localeCompare(b.title),
}
export function createCmsRenderSearchRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/search', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const query = (c.req.query('q') ?? '').trim(), tag = (c.req.query('tag') ?? '').trim().replace(/^#/, '').toLowerCase()
    if (!query && !tag) throw new ApiError(400, 'INVALID_SEARCH', 'Une recherche est requise.')
    const rawLimit = c.req.query('limit'), parsed = rawLimit ? Number(rawLimit) : 10
    if (!Number.isInteger(parsed)) throw new ApiError(400, 'INVALID_LIMIT', 'Limite invalide.')
    const sort = c.req.query('sort') ?? 'relevance'
    if (!['relevance', 'recent', 'likes'].includes(sort)) throw new ApiError(400, 'INVALID_SORT', 'Tri invalide.')
    const limit = Math.max(1, Math.min(25, parsed))
    return c.json(await runPublicSearch(deps, site, query, c.req.query('entity'), limit, tag, sort as Sort))
  })
  return router
}
export async function runPublicSearch(deps: SearchDeps, site: SiteDef, query: string, entityUid?: string, limit = 10, tag = '', sort: Sort = 'relevance') {
  const needle = query.toLocaleLowerCase(), schema = await deps.registry.getSchema(site.id)
  const selected = schema.entityTypes.filter((e) => !entityUid || e.uid === entityUid)
  const results: { id: string; entityUid: string; slug: string; title: string; excerpt: string; url: string; hashtags: string[]; score: number; likes: number; updatedAt: string }[] = []
  for (const entity of selected) {
    const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 1000 })
    for (const raw of docs.items) {
      if (raw.status && raw.status !== 'published') continue
      const doc = redactPublicDocument(raw, entity), slug = doc.slug ?? '', data = doc.data, hashtags = mergeHashtags(data)
      const fields = entity.fields.filter((f) => ['string', 'text'].includes(f.fieldType) && typeof data[f.name] === 'string').map((f) => String(data[f.name]))
      const title = String(data.title ?? (entity.mainField ? data[entity.mainField] : null) ?? doc.slug ?? '')
      if (tag && !hashtags.includes(tag)) continue
      if (query && ![slug, ...fields].join(' ').toLowerCase().includes(needle)) continue
      const t = title.toLowerCase(), s = slug.toLowerCase(), score = query ? s === needle ? 100 : s.includes(needle) ? 80 : t.includes(needle) ? 60 : 20 : 10
      const excerpt = String(data.body ?? data.excerpt ?? data.summary ?? data.description ?? '').slice(0, 180)
      const url = entity.pathPattern ? entity.pathPattern.replace(':slug', encodeURIComponent(slug)) : '/'
      const reactions = (raw as any).reactions, likes = typeof data.likes === 'number' ? data.likes : typeof reactions?.likes === 'number' ? reactions.likes : 0
      results.push({ id: doc.id, entityUid: entity.uid, slug, title, excerpt, url, hashtags, score, likes, updatedAt: String(raw.updatedAt ?? raw.createdAt ?? '') })
    }
  }
  results.sort(SEARCH_COMPARATORS[sort])
  return { siteSlug: site.slug, query, total: results.length, items: results.slice(0, limit).map(({ score: _score, ...item }) => item) }
}
