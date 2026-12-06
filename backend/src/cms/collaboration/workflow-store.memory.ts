import { randomUUID } from 'node:crypto'
import type { Workflow, WorkflowInput, WorkflowStore } from './workflow-store.js'
export function createMemoryWorkflowStore(): WorkflowStore {
  const rows: Workflow[] = []
  return {
    list: async (siteId) => rows.filter((row) => row.siteId === siteId),
    findForEntity: async (siteId, uid) => rows.find((row) => row.siteId === siteId && row.entityUids.includes(uid)) ?? null,
    create: async (siteId, input) => { const row = { ...input, requiredStageId: input.requiredStageId ?? null, isDefault: input.isDefault ?? false, siteId, id: randomUUID(), stages: input.stages.map((s) => ({ ...s, id: randomUUID() })) }; rows.push(row); return row },
    update: async (siteId, id, patch) => { const row = rows.find((item) => item.siteId === siteId && item.id === id); if (!row) return null; Object.assign(row, patch); if (patch.stages) row.stages = patch.stages.map((s) => ({ ...s, id: randomUUID() })); return row },
    delete: async (siteId, id) => { const i = rows.findIndex((row) => row.siteId === siteId && row.id === id); if (i < 0) return false; rows.splice(i, 1); return true },
  }
}
