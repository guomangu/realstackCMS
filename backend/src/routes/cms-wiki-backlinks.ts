import { Hono } from 'hono'
import type { RenderRouterDeps } from './cms-render.js'
import { ApiError } from '../lib/errors.js'
import { redactPublicDocument } from '../cms/documents/document-public-redaction.js'

export function extractWikiReferences(input: unknown): string[] {
  const text = typeof input === 'string' ? input : JSON.stringify(input ?? '')
  const found = new Set<string>()
  for (const match of text.matchAll(/\[\[([a-z0-9][a-z0-9_-]{0,79})\]\]|\/wiki\/([a-z0-9][a-z0-9_-]{0,79})(?:[/?#"'\s]|$)/gi)) {
    const slug = (match[1] ?? match[2] ?? '').toLowerCase()
    if (slug) found.add(slug)
    if (found.size >= 30) break
  }
  return [...found]
}

export function createWikiBacklinksRouter(deps: RenderRouterDeps): Hono {
  const router = new Hono()
  router.get('/api/v1/render/:siteSlug/wiki-backlinks/:slug', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const targetSlug = c.req.param('slug'), entityUid = c.req.query('entity') ?? 'wiki-page'
    const schema = await deps.registry.getSchema(site.id), entity = schema.entityTypes.find((item) => item.uid === entityUid)
    if (!entity) throw new ApiError(404, 'ENTITY_NOT_FOUND', 'Type de contenu introuvable.')
    const result = await deps.service.documents(site.id, entityUid).findMany({ status: 'published', limit: 10000 })
    const items = result.items.filter((raw) => raw.status === 'published' && raw.slug?.toLowerCase() !== targetSlug.toLowerCase()).map((raw) => redactPublicDocument(raw, entity))
      .filter((doc) => extractWikiReferences(doc.data).includes(targetSlug.toLowerCase()))
      .map((doc) => {
        const slug = doc.slug ?? '', data = doc.data, title = String(data.title ?? (entity.mainField ? data[entity.mainField] : undefined) ?? slug)
        const url = entity.pathPattern ? entity.pathPattern.replace(':slug', encodeURIComponent(slug)) : `/wiki/${encodeURIComponent(slug)}`
        return { id: doc.id, slug, title, url }
      })
    return c.json({ siteSlug: site.slug, slug: targetSlug, total: items.length, items })
  })
  return router
}
