import { and, eq } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsEndUserRoles, cmsEndUsers } from '../../db/schema.js'
import type { EndUser, EndUserRole, EndUserStore } from './end-user-store.js'
const role = (r: typeof cmsEndUserRoles.$inferSelect): EndUserRole => ({ ...r, permissions: r.permissions as string[] })
const user = (r: typeof cmsEndUsers.$inferSelect): EndUser => ({ id: r.id, siteId: r.siteId, email: r.email, username: r.username, roleSlug: r.roleSlug, confirmed: r.confirmed, blocked: r.blocked, createdAt: r.createdAt })
export function createDrizzleEndUserStore(): EndUserStore {
  return {
    listRoles: async (siteId) => (await getDb().select().from(cmsEndUserRoles).where(eq(cmsEndUserRoles.siteId, siteId))).map(role),
    createRole: async (siteId, input) => { const [r] = await getDb().insert(cmsEndUserRoles).values({ ...input, siteId }).returning(); return role(r) },
    updateRole: async (siteId, id, input) => { const [r] = await getDb().update(cmsEndUserRoles).set(input).where(and(eq(cmsEndUserRoles.siteId, siteId), eq(cmsEndUserRoles.id, id))).returning(); return r ? role(r) : null },
    deleteRole: async (siteId, id) => (await getDb().delete(cmsEndUserRoles).where(and(eq(cmsEndUserRoles.siteId, siteId), eq(cmsEndUserRoles.id, id))).returning()).length > 0,
    listUsers: async (siteId) => (await getDb().select().from(cmsEndUsers).where(eq(cmsEndUsers.siteId, siteId))).map(user),
    findById: async (siteId, id) => { const [row] = await getDb().select().from(cmsEndUsers).where(and(eq(cmsEndUsers.siteId, siteId), eq(cmsEndUsers.id, id))).limit(1); return row ? user(row) : null },
    findPasswordHashById: async (siteId, id) => { const [row] = await getDb().select({ passwordHash: cmsEndUsers.passwordHash }).from(cmsEndUsers).where(and(eq(cmsEndUsers.siteId, siteId), eq(cmsEndUsers.id, id))).limit(1); return row?.passwordHash ?? null },
    findByEmail: async (siteId, email) => { const [r] = await getDb().select().from(cmsEndUsers).where(and(eq(cmsEndUsers.siteId, siteId), eq(cmsEndUsers.email, email.toLowerCase()))); return r ? { ...user(r), passwordHash: r.passwordHash } : null },
    createUser: async (siteId, input) => { const [r] = await getDb().insert(cmsEndUsers).values({ ...input, siteId, email: input.email.toLowerCase() }).returning(); return user(r) },
    updateUser: async (siteId, id, input) => { const [r] = await getDb().update(cmsEndUsers).set(input).where(and(eq(cmsEndUsers.siteId, siteId), eq(cmsEndUsers.id, id))).returning(); return r ? user(r) : null },
    deleteUser: async (siteId, id) => (await getDb().delete(cmsEndUsers).where(and(eq(cmsEndUsers.siteId, siteId), eq(cmsEndUsers.id, id))).returning()).length > 0,
  }
}
