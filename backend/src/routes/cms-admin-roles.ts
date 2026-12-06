import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import type { RoleStore } from '../cms/auth/role-store.js'
import { ApiError } from '../lib/errors.js'

const Input = z.object({ slug: z.string().regex(/^[a-z][a-z0-9_-]{1,63}$/), name: z.string().min(1).max(120), permissions: z.array(z.string()).default([]), isSystem: z.boolean().default(false) })
export function createAdminRolesRouter(deps: { roles: RoleStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer, base = '/api/v1/admin/roles'
  router.get(base, async (c) => { await auth.authorize(c, 'roles:manage'); return c.json({ items: await deps.roles.list() }) })
  router.post(base, async (c) => { await auth.authorize(c, 'roles:manage'); return c.json(await deps.roles.create(Input.parse(await c.req.json())), 201) })
  router.patch(`${base}/:roleId`, async (c) => { await auth.authorize(c, 'roles:manage'); const patch = Input.partial().omit({ slug: true, isSystem: true }).parse(await c.req.json()); const row = await deps.roles.update(c.req.param('roleId'), patch); if (!row) throw new ApiError(404, 'ROLE_NOT_FOUND', 'Rôle introuvable.'); return c.json(row) })
  router.delete(`${base}/:roleId`, async (c) => { await auth.authorize(c, 'roles:manage'); const role = (await deps.roles.list()).find((r) => r.id === c.req.param('roleId')); if (!role) throw new ApiError(404, 'ROLE_NOT_FOUND', 'Rôle introuvable.'); if (role.isSystem) throw new ApiError(409, 'SYSTEM_ROLE_PROTECTED', 'Un rôle système ne peut pas être supprimé.'); await deps.roles.delete(role.id); return c.json({ deleted: true }) })
  return router
}
