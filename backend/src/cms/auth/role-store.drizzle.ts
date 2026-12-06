import { eq } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsRoles } from '../../db/schema.js'
import type { RoleStore } from './role-store.js'
export function createDrizzleRoleStore(): RoleStore {
  return {
    list: async () => getDb().select().from(cmsRoles).orderBy(cmsRoles.slug) as never,
    create: async (input) => { const [row] = await getDb().insert(cmsRoles).values(input).returning(); return { ...row, permissions: row.permissions as string[] } },
    update: async (id, patch) => { const [row] = await getDb().update(cmsRoles).set(patch).where(eq(cmsRoles.id, id)).returning(); return row ? { ...row, permissions: row.permissions as string[] } : null },
    delete: async (id) => (await getDb().delete(cmsRoles).where(eq(cmsRoles.id, id)).returning()).length > 0,
  }
}
