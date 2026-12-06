import { cmsGet, cmsSend } from './client-base';
import type { WorkflowDef, WorkflowStage } from '../types-parity';
const base = (slug: string) => `/api/v1/admin/sites/${slug}/workflows`;
export const cmsWorkflows = {
  list: (slug: string, signal?: AbortSignal) => cmsGet<{ items: WorkflowDef[] }>(base(slug), signal),
  create: (slug: string, body: Partial<WorkflowDef>) => cmsSend('POST', base(slug), body),
  update: (slug: string, id: string, body: Partial<WorkflowDef>) => cmsSend('PATCH', `${base(slug)}/${id}`, body),
  remove: (slug: string, id: string) => cmsSend('DELETE', `${base(slug)}/${id}`),
  setStage: (slug: string, body: { documentId: string; stageId: string; assigneeId?: string }) => cmsSend('POST', `${base(slug)}/stage`, body),
};
export type { WorkflowStage };
