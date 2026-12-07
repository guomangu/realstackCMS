import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'
import type { SiteDef } from '../cms/registry/registry.types.js'
import { mergeHashtags } from '../cms/events/tag-extractor.js'
type SearchDeps = Pick<RenderRouterDeps, 'registry' | 'service'>
export function createCmsRenderSearchRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/search', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const query = (c.req.query('q') ?? '').trim(), tag = (c.req.query('tag') ?? '').trim().replace(/^#/, '').toLowerCase()
    if (!query && !tag) throw new ApiError(400, 'INVALID_SEARCH', 'Une recherche est requise.')
    const rawLimit = c.req.query('limit'), parsed = rawLimit ? Number(rawLimit) : 10
    if (!Number.isInteger(parsed)) throw new ApiError(400, 'INVALID_LIMIT', 'Limite invalide.')
    const limit = Math.max(1, Math.min(25, parsed)), needle = query.toLocaleLowerCase()
    return c.json(await runPublicSearch(deps, site, query, c.req.query('entity'), limit, tag))
  })
  return router
}
export async function runPublicSearch(deps: SearchDeps, site: SiteDef, query: string, entityUid?: string, limit = 10, tag = '') {
  const needle = query.toLocaleLowerCase(), schema = await deps.registry.getSchema(site.id)
  const selected = schema.entityTypes.filter((e) => !entityUid || e.uid === entityUid)
  const results: { id: string; entityUid: string; slug: string; title: string; excerpt: string; url: string; hashtags: string[]; score: number }[] = []
  for (const entity of selected) {
    const docs = await deps.service.documents(site.id, entity.uid).findMany({ status: 'published', limit: 1000 })
    for (const raw of docs.items) {
      const doc = redactPublicDocument(raw, entity), slug = doc.slug ?? '', data = doc.data, hashtags = mergeHashtags(data)
      const fields = entity.fields.filter((f) => ['string', 'text'].includes(f.fieldType) && typeof data[f.name] === 'string').map((f) => String(data[f.name]))
      const title = String(data.title ?? (entity.mainField ? data[entity.mainField] : null) ?? doc.slug ?? '')
      if (tag && !hashtags.includes(tag)) continue
      if (query && ![slug, ...fields].join(' ').toLowerCase().includes(needle)) continue
      const t = title.toLowerCase(), s = slug.toLowerCase(), score = query ? s === needle ? 100 : s.includes(needle) ? 80 : t.includes(needle) ? 60 : 20 : 10
      const excerpt = String(data.body ?? data.excerpt ?? data.summary ?? data.description ?? '').slice(0, 180)
      const url = entity.pathPattern ? entity.pathPattern.replace(':slug', encodeURIComponent(slug)) : '/'
      results.push({ id: doc.id, entityUid: entity.uid, slug, title, excerpt, url, hashtags, score })
    }
  }
  results.sort((a, b) => b.score - a.score || a.title.localeCompare(b.title))
  return { siteSlug: site.slug, query, total: results.length, items: results.slice(0, limit).map(({ score: _score, ...item }) => item) }
}
