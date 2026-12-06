export interface EntityGroup { id: string; siteId: string; section: 'collection' | 'single'; parentId: string | null; name: string; position: number }
export type EntityGroupInput = Pick<EntityGroup, 'section' | 'name'> & Partial<Pick<EntityGroup, 'parentId' | 'position'>>
export interface EntityGroupStore {
  list(siteId: string): Promise<EntityGroup[]>
  create(siteId: string, input: EntityGroupInput): Promise<EntityGroup>
  update(siteId: string, id: string, patch: Partial<EntityGroupInput>): Promise<EntityGroup | null>
  delete(siteId: string, id: string): Promise<boolean>
}
export function createMemoryEntityGroupStore(): EntityGroupStore {
  const rows: EntityGroup[] = []
  return {
    list: async (siteId) => rows.filter((row) => row.siteId === siteId).sort((a, b) => a.position - b.position),
    create: async (siteId, input) => { const row = { ...input, parentId: input.parentId ?? null, position: input.position ?? 0, siteId, id: randomUUID() }; rows.push(row); return row },
    update: async (siteId, id, patch) => { const row = rows.find((item) => item.siteId === siteId && item.id === id); if (row) Object.assign(row, patch); return row ?? null },
    delete: async (siteId, id) => { const i = rows.findIndex((row) => row.siteId === siteId && row.id === id); if (i < 0) return false; rows.splice(i, 1); return true },
  }
}
import { randomUUID } from 'node:crypto'
