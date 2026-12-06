import { and, eq, isNull } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsMediaFolders } from '../../db/schema.js'
import type { MediaFolderStore } from './media-folder-store.js'

export function createDrizzleMediaFolderStore(): MediaFolderStore {
  return {
    list: async (siteId) => getDb().select().from(cmsMediaFolders).where(and(eq(cmsMediaFolders.siteId, siteId), isNull(cmsMediaFolders.deletedAt))),
    create: async (siteId, input) => {
      const path = input.path ?? input.name
      const [row] = await getDb().insert(cmsMediaFolders).values({ ...input, siteId, path }).returning()
      return row
    },
    update: async (siteId, id, patch) => {
      const [row] = await getDb().update(cmsMediaFolders).set(patch).where(and(eq(cmsMediaFolders.siteId, siteId), eq(cmsMediaFolders.id, id), isNull(cmsMediaFolders.deletedAt))).returning()
      return row ?? null
    },
    delete: async (siteId, id) => (await getDb().update(cmsMediaFolders).set({ deletedAt: new Date() }).where(and(eq(cmsMediaFolders.siteId, siteId), eq(cmsMediaFolders.id, id), isNull(cmsMediaFolders.deletedAt))).returning()).length > 0,
  }
}
