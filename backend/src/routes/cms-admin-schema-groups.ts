import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { EntityGroupStore } from '../cms/admin/entity-group-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { ApiError } from '../lib/errors.js'

const Input = z.object({ section: z.enum(['collection', 'single']).default('collection'), parentId: z.string().uuid().nullable().optional(), name: z.string().trim().min(1).max(120), position: z.number().int().min(0).default(0) })
export function createAdminSchemaGroupsRouter(deps: { sites: SiteStore; groups: EntityGroupStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const ctx = async (c: { req: { param: (key: string) => string } }) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    return site
  }
  const base = '/api/v1/admin/sites/:siteSlug/entity-groups'
  router.get(base, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await deps.groups.list((await ctx(c)).id) }) })
  router.post(base, async (c) => { await auth.authorize(c, 'schema:write'); return c.json(await deps.groups.create((await ctx(c)).id, Input.parse(await c.req.json())), 201) })
  router.patch(`${base}/:groupId`, async (c) => {
    await auth.authorize(c, 'schema:write'); const row = await deps.groups.update((await ctx(c)).id, c.req.param('groupId'), Input.partial().parse(await c.req.json()))
    if (!row) throw new ApiError(404, 'ENTITY_GROUP_NOT_FOUND', 'Groupe introuvable.')
    return c.json(row)
  })
  router.delete(`${base}/:groupId`, async (c) => { await auth.authorize(c, 'schema:write'); if (!(await deps.groups.delete((await ctx(c)).id, c.req.param('groupId')))) throw new ApiError(404, 'ENTITY_GROUP_NOT_FOUND', 'Groupe introuvable.'); return c.json({ deleted: true }) })
  return router
}
