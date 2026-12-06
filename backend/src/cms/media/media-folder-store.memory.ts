import { randomUUID } from 'node:crypto'
import type { MediaFolderStore } from './media-folder-store.js'
export function createMemoryMediaFolderStore(): MediaFolderStore {
  const rows: Array<{ id: string; siteId: string; parentId: string | null; name: string; path: string; createdAt: Date; deletedAt?: Date }> = []
  return {
    list: async (siteId) => rows.filter((r) => r.siteId === siteId && !r.deletedAt),
    create: async (siteId, input) => { const row = { ...input, siteId, id: randomUUID(), parentId: input.parentId ?? null, path: input.path ?? input.name, createdAt: new Date() }; rows.push(row); return row },
    update: async (siteId, id, patch) => { const row = rows.find((r) => r.siteId === siteId && r.id === id && !r.deletedAt); if (row) Object.assign(row, patch); return row ?? null },
    delete: async (siteId, id) => { const row = rows.find((r) => r.siteId === siteId && r.id === id && !r.deletedAt); if (!row) return false; row.deletedAt = new Date(); return true },
  }
}
