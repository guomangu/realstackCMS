import { randomUUID } from 'node:crypto'
export interface Bookmark { id: string; siteId: string; userId: string; entityUid: string; documentId: string; slug: string | null; title: string | null; createdAt: string }
export type BookmarkInput = { entityUid: string; documentId: string; slug?: string; title?: string }
export interface BookmarkStore {
  listByUser(siteId: string, userId: string): Promise<Bookmark[]>
  save(siteId: string, userId: string, input: BookmarkInput): Promise<Bookmark>
  remove(siteId: string, userId: string, entityUid: string, documentId: string): Promise<boolean>
}
export function createMemoryBookmarkStore(): BookmarkStore {
  const rows: Bookmark[] = []
  return {
    listByUser: async (siteId, userId) => rows.filter((item) => item.siteId === siteId && item.userId === userId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
    save: async (siteId, userId, input) => {
      const current = rows.find((item) => item.siteId === siteId && item.userId === userId && item.entityUid === input.entityUid && item.documentId === input.documentId)
      if (current) { current.slug = input.slug ?? null; current.title = input.title ?? null; return current }
      const item = { id: randomUUID(), siteId, userId, entityUid: input.entityUid, documentId: input.documentId, slug: input.slug ?? null, title: input.title ?? null, createdAt: new Date().toISOString() }; rows.push(item); return item
    },
    remove: async (siteId, userId, entityUid, documentId) => { const index = rows.findIndex((item) => item.siteId === siteId && item.userId === userId && item.entityUid === entityUid && item.documentId === documentId); if (index < 0) return false; rows.splice(index, 1); return true },
  }
}
