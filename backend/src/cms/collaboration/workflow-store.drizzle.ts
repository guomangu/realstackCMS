import { and, asc, eq } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsWorkflowStages, cmsWorkflows } from '../../db/schema.js'
import type { Workflow, WorkflowInput, WorkflowStore } from './workflow-store.js'

const stage = (r: typeof cmsWorkflowStages.$inferSelect) => ({ id: r.id, name: r.name, color: r.color, position: r.position, permissionsCanMoveFrom: r.permissionsCanMoveFrom as string[], permissionsCanMoveTo: r.permissionsCanMoveTo as string[] })
export function createDrizzleWorkflowStore(): WorkflowStore {
  const load = async (id: string): Promise<Workflow | null> => { const [r] = await getDb().select().from(cmsWorkflows).where(eq(cmsWorkflows.id, id)); if (!r) return null; const rows = await getDb().select().from(cmsWorkflowStages).where(eq(cmsWorkflowStages.workflowId, id)).orderBy(asc(cmsWorkflowStages.position)); return { id: r.id, siteId: r.siteId, name: r.name, entityUids: r.entityUids as string[], requiredStageId: r.requiredStageId, isDefault: r.isDefault, stages: rows.map(stage) } }
  const addStages = async (id: string, stages: WorkflowInput['stages']) => { for (const [position, s] of stages.entries()) await getDb().insert(cmsWorkflowStages).values({ ...s, workflowId: id, position: s.position ?? position }) }
  return {
    list: async (siteId) => { const rows = await getDb().select().from(cmsWorkflows).where(eq(cmsWorkflows.siteId, siteId)); return (await Promise.all(rows.map((r) => load(r.id))).then((all) => all.filter((x): x is Workflow => !!x))) },
    findForEntity: async (siteId, uid) => { const rows = await getDb().select().from(cmsWorkflows).where(eq(cmsWorkflows.siteId, siteId)); const row = rows.find((r) => (r.entityUids as string[]).includes(uid)); return row ? load(row.id) : null },
    create: async (siteId, input) => { const [r] = await getDb().insert(cmsWorkflows).values({ siteId, name: input.name, entityUids: input.entityUids, requiredStageId: input.requiredStageId, isDefault: input.isDefault }).returning(); await addStages(r.id, input.stages); return (await load(r.id))! },
    update: async (siteId, id, input) => { const [r] = await getDb().update(cmsWorkflows).set({ name: input.name, entityUids: input.entityUids, requiredStageId: input.requiredStageId, isDefault: input.isDefault }).where(and(eq(cmsWorkflows.id, id), eq(cmsWorkflows.siteId, siteId))).returning(); if (!r) return null; if (input.stages) { await getDb().delete(cmsWorkflowStages).where(eq(cmsWorkflowStages.workflowId, id)); await addStages(id, input.stages) } return load(id) },
    delete: async (siteId, id) => { await getDb().delete(cmsWorkflowStages).where(eq(cmsWorkflowStages.workflowId, id)); return (await getDb().delete(cmsWorkflows).where(and(eq(cmsWorkflows.siteId, siteId), eq(cmsWorkflows.id, id))).returning()).length > 0 },
  }
}
