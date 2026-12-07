import { and, desc, eq } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsBookmarks } from '../../db/schema/bookmarks.js'
import type { Bookmark, BookmarkStore } from './bookmark-store.js'

const hydrate = (row: typeof cmsBookmarks.$inferSelect): Bookmark => ({ ...row, createdAt: row.createdAt.toISOString() })
export function createDrizzleBookmarkStore(): BookmarkStore {
  const db = () => getDb()
  return {
    listByUser: async (siteId, userId) => (await db().select().from(cmsBookmarks).where(and(eq(cmsBookmarks.siteId, siteId), eq(cmsBookmarks.userId, userId))).orderBy(desc(cmsBookmarks.createdAt))).map(hydrate),
    save: async (siteId, userId, input) => {
      const [row] = await db().insert(cmsBookmarks).values({ siteId, userId, ...input }).onConflictDoUpdate({ target: [cmsBookmarks.siteId, cmsBookmarks.userId, cmsBookmarks.entityUid, cmsBookmarks.documentId], set: { slug: input.slug ?? null, title: input.title ?? null } }).returning()
      return hydrate(row)
    },
    remove: async (siteId, userId, entityUid, documentId) => (await db().delete(cmsBookmarks).where(and(eq(cmsBookmarks.siteId, siteId), eq(cmsBookmarks.userId, userId), eq(cmsBookmarks.entityUid, entityUid), eq(cmsBookmarks.documentId, documentId))).returning({ id: cmsBookmarks.id })).length > 0,
  }
}
