import { Hono } from 'hono'
import { ApiError } from '../lib/errors.js'
import type { RenderRouterDeps } from './cms-render.js'
import type { TaxonomyStore } from '../cms/canvas/taxonomy-store.js'
export function createWikiTocRouter(deps: RenderRouterDeps & { taxonomies?: TaxonomyStore }): Hono {
  const r = new Hono()
  r.get('/api/v1/render/:siteSlug/wiki-toc', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const page = await deps.service.documents(site.id, 'wiki-page').findMany({ limit: 1000, status: 'published' })
    const tax = (await deps.taxonomies?.list(site.id) ?? []).find((x) => x.uid === 'wiki-sections')
    const terms = tax && deps.taxonomies ? await deps.taxonomies.listTerms(site.id, tax.id) : []
    const groups = new Map(terms.map((t) => [t.slug, { slug: t.slug, name: t.name, items: [] as { id: string; slug: string; title: string; url: string }[] }]))
    for (const doc of page.items) {
      const key = String(doc.data.section ?? 'general'), group = groups.get(key) ?? groups.get('general') ?? { slug: 'general', name: 'Général', items: [] }
      group.items.push({ id: doc.id, slug: doc.slug ?? doc.id, title: String(doc.data.title ?? doc.slug ?? doc.id), url: `/wiki/${doc.slug ?? doc.id}` })
      groups.set(group.slug, group)
    }
    return c.json({ siteSlug: site.slug, sections: [...groups.values()] })
  })
  return r
}
