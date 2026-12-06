import { Hono } from 'hono'
import { z } from 'zod'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { CanvasStore } from '../cms/canvas/canvas-store.js'
import { BUILTIN_COMPONENTS } from '../cms/canvas/builtin-components.js'
import { evaluateCanvasTree } from '../cms/canvas/canvas-evaluator.js'
import { validateCanvasTree } from '../cms/canvas/canvas-validator.js'
import { ApiError } from '../lib/errors.js'
import { renderCodeTemplate, sanitizeScopedCss } from '../cms/canvas/code-template.js'
const object = z.record(z.string(), z.unknown()), treeSchema = z.array(object)
const api = (x: Record<string, unknown>) => ({ ...x, uid: x.uid, type: x.uid, label: x.name, usageHints: x.usageHints ?? [], examples: x.examples ?? [], propsSchema: x.propsSchema ?? {}, slotsSchema: x.slotsSchema ?? {}, kind: x.kind ?? 'composed' })
export interface CanvasAdminDeps { sites: SiteStore; canvas: CanvasStore; authorizer?: Authorizer; preview?: (siteId: string, props: Record<string, unknown>, context: Record<string, unknown>) => Promise<Record<string, unknown>[]> }
export function createAdminCanvasRouter(d: CanvasAdminDeps): Hono {
  const r = new Hono(), auth = d.authorizer ?? allowAllAuthorizer, base = '/api/v1/admin/sites/:siteSlug', site = async (slug: string) => { const s = await d.sites.findBySlug(slug); if (!s) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found'); return s }
  r.get(`${base}/canvas-components`, async (c) => { await auth.authorize(c, 'schema:read'); const s = await site(c.req.param('siteSlug')), custom = await d.canvas.listComponents(s.id), builtins = BUILTIN_COMPONENTS.map((x) => api({ ...x, category: x.uid.split('.')[0], isPublished: true })); return c.json({ items: [...builtins, ...custom.map(api)] }) })
  r.post(`${base}/canvas-components`, async (c) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')), v = object.parse(await c.req.json()), uid = z.string().min(1).parse(v.uid ?? v.type); return c.json(api(await d.canvas.saveComponent(s.id, uid, v)), 201) })
  r.patch(`${base}/canvas-components/:uid`, async (c) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')); return c.json(api(await d.canvas.saveComponent(s.id, c.req.param('uid'), object.parse(await c.req.json())))) })
  r.post(`${base}/canvas-components/:uid/preview`, async (c) => { await auth.authorize(c, 'schema:read'); const s = await site(c.req.param('siteSlug')), comp = (await d.canvas.listComponents(s.id)).find(x => x.uid === c.req.param('uid')); if (!comp) throw new ApiError(404, 'CANVAS_COMPONENT_NOT_FOUND', 'Not found'); const body = object.parse(await c.req.json().catch(() => ({}))); return c.json({ uid: comp.uid, html: renderCodeTemplate(String(comp.codeTemplate ?? ''), (body.props ?? {}) as Record<string, unknown>), css: sanitizeScopedCss(String(comp.scopedCss ?? '')) }) })
  r.delete(`${base}/canvas-components/:uid`, async (c) => { await auth.authorize(c, 'schema:write'); if (!(await d.canvas.deleteComponent((await site(c.req.param('siteSlug'))).id, c.req.param('uid')))) throw new ApiError(404, 'CANVAS_COMPONENT_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) })
  r.post(`${base}/canvas/validate`, async (c) => { await auth.authorize(c, 'schema:read'); const s = await site(c.req.param('siteSlug')), body = object.parse(await c.req.json()), tree = treeSchema.parse(body.tree); return c.json({ valid: (await validateCanvasTree(tree as never, await d.canvas.listComponents(s.id) as never)).length === 0, errors: validateCanvasTree(tree as never, await d.canvas.listComponents(s.id) as never) }) })
  r.post(`${base}/canvas/preview`, async (c) => { await auth.authorize(c, 'schema:read'); const s = await site(c.req.param('siteSlug')), b = object.parse(await c.req.json()), tree = treeSchema.parse(b.tree) as never; const components = await d.canvas.listComponents(s.id), errors = validateCanvasTree(tree, components as never); if (errors.length) throw new ApiError(400, 'INVALID_CANVAS_TREE', errors.join('; ')); return c.json({ tree: await evaluateCanvasTree(tree, { routeEntity: b.entity as never, routeParams: b.routeParams as never, query: d.preview ? (p, ctx) => d.preview!(s.id, p, ctx as never) : undefined }) }) })
  r.post(`${base}/canvas/query-preview`, async (c) => { await auth.authorize(c, 'schema:read'); const s = await site(c.req.param('siteSlug')), b = object.parse(await c.req.json()), items = d.preview ? await d.preview(s.id, { entityUid: b.entityUid ?? b.entity, viewUid: b.viewUid ?? b.view, limit: b.limit, sort: b.sort, filters: b.filters }, {}) : []; return c.json({ items, total: items.length }) })
  r.get(`${base}/regions`, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await d.canvas.listRegions((await site(c.req.param('siteSlug'))).id) }) })
  r.post(`${base}/regions`, async (c) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')), v = object.parse(await c.req.json()); return c.json(await d.canvas.saveRegion(s.id, null, v), 201) })
  const updateRegion = async (c: any) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')); return c.json(await d.canvas.saveRegion(s.id, c.req.param('regionId'), object.parse(await c.req.json()))) }
  r.patch(`${base}/regions/:regionId`, updateRegion); r.put(`${base}/regions/:regionId`, updateRegion)
  r.delete(`${base}/regions/:regionId`, async (c) => { await auth.authorize(c, 'schema:write'); if (!(await d.canvas.deleteRegion((await site(c.req.param('siteSlug'))).id, c.req.param('regionId')))) throw new ApiError(404, 'REGION_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) })
  r.get(`${base}/patterns`, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await d.canvas.listPatterns((await site(c.req.param('siteSlug'))).id) }) })
  r.post(`${base}/patterns`, async (c) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')); return c.json(await d.canvas.savePattern(s.id, object.parse(await c.req.json())), 201) })
  r.patch(`${base}/patterns/:patternId`, async (c) => { await auth.authorize(c, 'schema:write'); const s = await site(c.req.param('siteSlug')); return c.json(await d.canvas.savePattern(s.id, object.parse(await c.req.json()), c.req.param('patternId'))) })
  r.delete(`${base}/patterns/:patternId`, async (c) => { await auth.authorize(c, 'schema:write'); if (!(await d.canvas.deletePattern((await site(c.req.param('siteSlug'))).id, c.req.param('patternId')))) throw new ApiError(404, 'PATTERN_NOT_FOUND', 'Not found'); return c.json({ deleted: true }) })
  return r
}
