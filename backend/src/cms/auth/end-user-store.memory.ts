import { randomUUID } from 'node:crypto'
import type { EndUser, EndUserInput, EndUserRole, EndUserRoleInput, EndUserStore } from './end-user-store.js'
export function createMemoryEndUserStore(): EndUserStore {
  const users: Array<EndUser & { passwordHash: string }> = [], roles: EndUserRole[] = []
  return {
    listRoles: async (siteId) => roles.filter((r) => r.siteId === siteId),
    createRole: async (siteId, input: EndUserRoleInput) => { const r = { ...input, siteId, id: randomUUID(), description: input.description ?? '', permissions: input.permissions ?? [], isSystem: input.isSystem ?? false }; roles.push(r); return r },
    updateRole: async (siteId, id, patch) => { const row = roles.find((r) => r.siteId === siteId && r.id === id); if (row) Object.assign(row, patch); return row ?? null },
    deleteRole: async (siteId, id) => { const i = roles.findIndex((r) => r.siteId === siteId && r.id === id); if (i < 0) return false; roles.splice(i, 1); return true },
    listUsers: async (siteId) => users.filter((u) => u.siteId === siteId).map(({ passwordHash: _, ...u }) => u),
    findById: async (siteId, id) => { const row = users.find((u) => u.siteId === siteId && u.id === id); if (!row) return null; const { passwordHash: _, ...safe } = row; return safe },
    findPasswordHashById: async (siteId, id) => users.find((u) => u.siteId === siteId && u.id === id)?.passwordHash ?? null,
    findByEmail: async (siteId, email) => users.find((u) => u.siteId === siteId && u.email === email.toLowerCase()) ?? null,
    createUser: async (siteId, input: EndUserInput) => { const u = { id: randomUUID(), siteId, email: input.email.toLowerCase(), username: input.username ?? null, roleSlug: input.roleSlug ?? 'authenticated', confirmed: input.confirmed ?? false, blocked: input.blocked ?? false, createdAt: new Date(), passwordHash: input.passwordHash }; users.push(u); const { passwordHash: _, ...safe } = u; return safe },
    updateUser: async (siteId, id, patch) => { const row = users.find((u) => u.siteId === siteId && u.id === id); if (row) Object.assign(row, patch); if (!row) return null; const { passwordHash: _, ...safe } = row; return safe },
    deleteUser: async (siteId, id) => { const i = users.findIndex((u) => u.siteId === siteId && u.id === id); if (i < 0) return false; users.splice(i, 1); return true },
  }
}
