export interface WorkflowStage { id: string; name: string; color: string; position: number; permissionsCanMoveFrom: string[]; permissionsCanMoveTo: string[] }
export interface Workflow { id: string; siteId: string; name: string; entityUids: string[]; requiredStageId: string | null; isDefault: boolean; stages: WorkflowStage[] }
export type WorkflowInput = { name: string; entityUids: string[]; requiredStageId?: string | null; isDefault?: boolean; stages: Array<Omit<WorkflowStage, 'id'>> }
export interface WorkflowStore {
  list(siteId: string): Promise<Workflow[]>
  findForEntity(siteId: string, entityUid: string): Promise<Workflow | null>
  create(siteId: string, input: WorkflowInput): Promise<Workflow>
  update(siteId: string, id: string, input: Partial<WorkflowInput>): Promise<Workflow | null>
  delete(siteId: string, id: string): Promise<boolean>
}
