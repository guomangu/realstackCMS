import { and, asc, eq } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsEntityGroups } from '../../db/schema.js'
import type { EntityGroupStore } from './entity-group-store.js'

export function createDrizzleEntityGroupStore(): EntityGroupStore {
  return {
    list: async (siteId) => (await getDb().select().from(cmsEntityGroups).where(eq(cmsEntityGroups.siteId, siteId)).orderBy(asc(cmsEntityGroups.position))).map((row) => ({ ...row, section: row.section as 'collection' | 'single' })),
    create: async (siteId, input) => {
      const [row] = await getDb().insert(cmsEntityGroups).values({ ...input, parentId: input.parentId ?? null, position: input.position ?? 0, siteId }).returning()
      return { ...row, section: row.section as 'collection' | 'single' }
    },
    update: async (siteId, id, patch) => {
      const [row] = await getDb().update(cmsEntityGroups).set(patch).where(and(eq(cmsEntityGroups.siteId, siteId), eq(cmsEntityGroups.id, id))).returning()
      return row ? { ...row, section: row.section as 'collection' | 'single' } : null
    },
    delete: async (siteId, id) => (await getDb().delete(cmsEntityGroups).where(and(eq(cmsEntityGroups.siteId, siteId), eq(cmsEntityGroups.id, id))).returning()).length > 0,
  }
}
