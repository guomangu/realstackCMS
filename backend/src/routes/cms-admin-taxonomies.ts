import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { TaxonomyStore } from '../cms/canvas/taxonomy-store.js'
import { ApiError } from '../lib/errors.js'
const Taxonomy = z.object({ uid: z.string().regex(/^[a-z0-9_-]+$/).optional(), slug: z.string().regex(/^[a-z0-9_-]+$/).optional(), name: z.string().min(1), description: z.string().optional() }).refine((v) => Boolean(v.uid ?? v.slug), { message: 'uid requis' })
const Term = z.object({ slug: z.string().min(1), name: z.string().min(1), parentId: z.string().uuid().nullable().optional(), position: z.number().int().default(0) })
export function createAdminTaxonomiesRouter(d: { sites: SiteStore; taxonomies: TaxonomyStore; authorizer?: Authorizer }): Hono {
  const r = new Hono(), auth = d.authorizer ?? allowAllAuthorizer, base = '/api/v1/admin/sites/:siteSlug/taxonomies'
  const site = async (slug: string) => { const s = await d.sites.findBySlug(slug); if (!s) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found'); return s }
  r.get(base, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await d.taxonomies.list((await site(c.req.param('siteSlug'))).id) }) })
  r.post(base, async (c) => { await auth.authorize(c, 'schema:write'); const v = Taxonomy.parse(await c.req.json()); return c.json(await d.taxonomies.create((await site(c.req.param('siteSlug'))).id, { uid: v.uid ?? v.slug!, name: v.name, description: v.description }), 201) })
  r.delete(`${base}/:taxId`, async (c) => { await auth.authorize(c, 'schema:write'); if (!(await d.taxonomies.remove((await site(c.req.param('siteSlug'))).id, c.req.param('taxId')))) throw new ApiError(404, 'TAXONOMY_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) })
  r.get(`${base}/:taxId/terms`, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await d.taxonomies.listTerms((await site(c.req.param('siteSlug'))).id, c.req.param('taxId')) }) })
  r.post(`${base}/:taxId/terms`, async (c) => { await auth.authorize(c, 'schema:write'); return c.json(await d.taxonomies.addTerm((await site(c.req.param('siteSlug'))).id, c.req.param('taxId'), Term.parse(await c.req.json())), 201) })
  const delTerm = async (c: any) => { await auth.authorize(c, 'schema:write'); if (!(await d.taxonomies.removeTerm((await site(c.req.param('siteSlug'))).id, c.req.param('termId')))) throw new ApiError(404, 'TERM_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) }
  r.delete(`${base}/terms/:termId`, delTerm); r.delete(`${base}/:taxId/terms/:termId`, delTerm)
  return r
}
