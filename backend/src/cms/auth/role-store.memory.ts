import { randomUUID } from 'node:crypto'
import type { CmsRole, RoleStore } from './role-store.js'
export function createMemoryRoleStore(initial: CmsRole[] = []): RoleStore {
  const rows = [...initial]
  return {
    list: async () => [...rows],
    create: async (input) => { const row = { ...input, id: randomUUID() }; rows.push(row); return row },
    update: async (id, patch) => { const row = rows.find((r) => r.id === id); if (row) Object.assign(row, patch); return row ?? null },
    delete: async (id) => { const i = rows.findIndex((r) => r.id === id); if (i < 0) return false; rows.splice(i, 1); return true },
  }
}
