import { Hono, type Context } from 'hono'
import { z } from 'zod'
import type { SmartTableStore } from '../cms/smart-tables/smart-table-store.js'
import { exportSmartTableCsv, querySmartTableRows } from '../cms/smart-tables/smart-table-query-service.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

export function createSmartTableRouter(d: { store: SmartTableStore; sites: SiteStore; authorizer?: Authorizer }) {
  const r = new Hono(), a = d.authorizer ?? allowAllAuthorizer, b = '/api/v1/admin/sites/:siteSlug/tables'
  const site = async (slug: string) => {
    const result = await d.sites.findBySlug(slug)
    if (!result) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
    return result
  }
  const table = async (siteId: string, id: string) => {
    const result = (await d.store.listTables(siteId)).find((item) => item.id === id || item.slug === id)
    if (!result) throw new ApiError(404, 'TABLE_NOT_FOUND', 'Not found')
    return result
  }
  const schema = z.object({ name: z.string().min(1), slug: z.string().min(1), columns: z.array(z.string()).default([]), public: z.boolean().default(false) })
  const querySchema = z.object({ filters: z.array(z.object({ field: z.string(), op: z.enum(['eq', 'neq', 'contains', 'startsWith', 'gt', 'gte', 'lt', 'lte', 'in', 'exists']), value: z.unknown().optional() })).default([]), sort: z.array(z.object({ field: z.string(), direction: z.enum(['asc', 'desc']).optional() })).default([]), limit: z.number().int().min(0).max(10000).default(10000), offset: z.number().int().min(0).default(0) })
  r.get(b, async (c) => { await a.authorize(c, 'sites:read'); const s = await site(c.req.param('siteSlug')); return c.json({ items: await d.store.listTables(s.id) }) })
  r.post(b, async (c) => { await a.authorize(c, 'sites:write'); const s = await site(c.req.param('siteSlug')), v = schema.parse(await c.req.json()); return c.json(await d.store.createTable({ siteId: s.id, ...v }), 201) })
  r.patch(`${b}/:id`, async (c) => { await a.authorize(c, 'sites:write'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')), v = schema.partial().parse(await c.req.json()); Object.assign(t, v); return c.json(t) })
  r.delete(`${b}/:id`, async (c) => { await a.authorize(c, 'sites:write'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')); await d.store.deleteTable(t.id); return c.json({ deleted: true }) })
  r.get(`${b}/:id/rows`, async (c) => { await a.authorize(c, 'sites:read'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')); return c.json({ items: await d.store.listRows(t.id) }) })
  r.post(`${b}/:id/rows`, async (c) => { await a.authorize(c, 'sites:write'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')), v = z.object({ key: z.string().min(1), data: z.record(z.string(), z.unknown()) }).parse(await c.req.json()); return c.json(await d.store.upsertRow(t.id, v.key, v.data), 201) })
  r.delete(`${b}/:id/rows/:key`, async (c) => { await a.authorize(c, 'sites:write'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')); if (!await d.store.deleteRow(t.id, c.req.param('key'))) throw new ApiError(404, 'TABLE_ROW_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) })
  r.post('/api/v1/admin/sites/:siteSlug/smart-tables/:id/query', async (c) => { await a.authorize(c, 'sites:read'); const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('id')), q = querySchema.parse(await c.req.json()); return c.json(await querySmartTableRows(d.store, t.id, q)) })
  const csv = async (c: Context) => { await a.authorize(c, 'sites:read'); const s = await site(c.req.param('siteSlug')!), t = await table(s.id, c.req.param('id')!); return c.body(await exportSmartTableCsv(d.store, t.id, {}, t.columns), 200, { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${t.slug}.csv"` }) }
  r.get(`${b}/:id/export.csv`, csv)
  r.get('/api/v1/admin/sites/:siteSlug/smart-tables/:id/export.csv', csv)
  r.get('/api/v1/render/:siteSlug/tables/:slug', async (c) => { const s = await site(c.req.param('siteSlug')), t = await table(s.id, c.req.param('slug')); if (!t.public) throw new ApiError(404, 'TABLE_NOT_FOUND', 'Not found'); return c.json({ ...t, rows: await d.store.listRows(t.id) }) })
  r.get('/api/v1/render/:siteSlug/tables', async (c) => { const s = await site(c.req.param('siteSlug')); return c.json({ items: (await d.store.listTables(s.id)).filter((item) => item.public) }) })
  return r
}
