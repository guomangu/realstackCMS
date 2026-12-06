import { Hono } from 'hono'
import { z } from 'zod'
import { allowAllAuthorizer, hasScope, type Authorizer } from '../cms/auth/authorizer.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import type { WorkflowStore } from '../cms/collaboration/workflow-store.js'
import type { DocumentStore } from '../cms/documents/document-store.types.js'
import { ApiError } from '../lib/errors.js'

const Stage = z.object({ name: z.string().min(1).max(80), color: z.string().default('#888888'), position: z.number().int().default(0), permissionsCanMoveFrom: z.array(z.string()).default([]), permissionsCanMoveTo: z.array(z.string()).default([]) })
const Input = z.object({ name: z.string().min(1), entityUids: z.array(z.string()), requiredStageId: z.string().uuid().nullable().optional(), isDefault: z.boolean().default(false), stages: z.array(Stage) })
export function createAdminWorkflowsRouter(deps: { sites: SiteStore; workflows: WorkflowStore; docs: DocumentStore; authorizer?: Authorizer }): Hono {
  const router = new Hono(), auth = deps.authorizer ?? allowAllAuthorizer
  const siteId = async (slug: string) => { const site = await deps.sites.findBySlug(slug); if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.'); return site.id }
  const base = '/api/v1/admin/sites/:siteSlug/workflows'
  router.get(base, async (c) => { await auth.authorize(c, 'schema:read'); return c.json({ items: await deps.workflows.list(await siteId(c.req.param('siteSlug'))) }) })
  router.post(base, async (c) => { await auth.authorize(c, 'schema:write'); return c.json(await deps.workflows.create(await siteId(c.req.param('siteSlug')), Input.parse(await c.req.json())), 201) })
  router.patch(`${base}/:workflowId`, async (c) => { await auth.authorize(c, 'schema:write'); const row = await deps.workflows.update(await siteId(c.req.param('siteSlug')), c.req.param('workflowId'), Input.partial().parse(await c.req.json())); if (!row) throw new ApiError(404, 'WORKFLOW_NOT_FOUND', 'Workflow introuvable.'); return c.json(row) })
  router.delete(`${base}/:workflowId`, async (c) => { await auth.authorize(c, 'schema:write'); if (!await deps.workflows.delete(await siteId(c.req.param('siteSlug')), c.req.param('workflowId'))) throw new ApiError(404, 'WORKFLOW_NOT_FOUND', 'Workflow introuvable.'); return c.json({ deleted: true }) })
  router.post('/api/v1/cms/:siteSlug/:entityUid/:docId/stage', async (c) => {
    const actor = await auth.authorize(c, 'content:review'), sid = await siteId(c.req.param('siteSlug')), body = z.object({ stageId: z.string().uuid(), assigneeId: z.string().uuid().nullable().optional() }).parse(await c.req.json())
    const workflow = await deps.workflows.findForEntity(sid, c.req.param('entityUid'))
    const stage = workflow?.stages.find((s) => s.id === body.stageId), doc = await deps.docs.findByIdOrSlug(sid, c.req.param('entityUid'), c.req.param('docId'))
    if (!workflow || !stage || !doc) throw new ApiError(404, 'WORKFLOW_STAGE_NOT_FOUND', 'Workflow, étape ou document introuvable.')
    if (doc.workflowStageId && !workflow.stages.find((s) => s.id === doc.workflowStageId)?.permissionsCanMoveFrom.every((scope) => hasScope(actor, scope))) throw new ApiError(403, 'WORKFLOW_FORBIDDEN', 'Transition refusée.')
    if (!stage.permissionsCanMoveTo.every((scope) => hasScope(actor, scope))) throw new ApiError(403, 'WORKFLOW_FORBIDDEN', 'Transition refusée.')
    const updated = await deps.docs.updateDocument(doc.id, { workflowStageId: stage.id, assigneeId: body.assigneeId ?? null })
    return c.json({ documentId: doc.id, workflowStageId: updated?.workflowStageId, assigneeId: updated?.assigneeId })
  })
  return router
}
