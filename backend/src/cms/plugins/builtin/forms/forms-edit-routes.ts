import type { Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../../../../lib/errors.js'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { FormsRouterDeps } from './forms-routes.js'
import { computeFormValues, validateSubmissionV2 } from './forms-logic.js'
import { createMappedContent } from './forms-content-creator.js'
import { ownsSubmission } from './forms-moderation.js'
import { moderateFormSubmission } from './forms-moderation.js'
import { resolveFormCaller } from './forms-caller.js'
const EditBody = z.object({ data: z.record(z.string(), z.unknown()).optional(), draft: z.boolean().optional() })

export function registerFormEditRoutes(router: Hono, deps: FormsRouterDeps, auth: Authorizer): void {
  router.patch('/api/v1/forms/:siteSlug/:formUid/submissions/:id', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const form = await deps.store.findFormByUid(site.id, c.req.param('formUid'))
    const sub = await deps.store.findSubmissionById(c.req.param('id'))
    if (!form || !sub || sub.formId !== form.id || !(form.accessPolicy as { editOwn?: boolean } | undefined)?.editOwn) throw new ApiError(403, 'FORBIDDEN', 'Modification interdite.')
    const caller = await resolveFormCaller(c, site.id, auth, deps.endUserSecret, deps.endUsers)
    if (!ownsSubmission(sub, caller.actor, c.req.header('x-edit-token'))) throw new ApiError(caller.actor || c.req.header('x-edit-token') ? 403 : 401, 'FORBIDDEN', 'Modification interdite.')
    const body = EditBody.parse(await c.req.json())
    const data = body.data ?? sub.data, computed = computeFormValues(form.fields, data)
    if (!body.draft && validateSubmissionV2(form, data, computed).length) return c.json({ ok: false, errors: validateSubmissionV2(form, data, computed) }, 400)
    const moderationStatus = body.draft ? 'draft' : sub.moderationStatus === 'draft' ? form.moderationEnabled ? 'pending' : 'published' : sub.moderationStatus
    let updated = await deps.store.updateSubmission(sub.id, { data, computed, moderationStatus })
    if (moderationStatus === 'published' && form.contentMapping && deps.documents && updated) {
      const targetDocumentId = await createMappedContent(deps.documents, form, updated, true)
      updated = await deps.store.updateSubmission(sub.id, { targetDocumentId }) ?? updated
    }
    return c.json({ ok: true, id: updated?.id, status: updated?.status, moderationStatus: updated?.moderationStatus, computed: updated?.computed ?? {}, targetDocumentId: updated?.targetDocumentId ?? null })
  })
  router.post('/api/v1/admin/sites/:siteSlug/submissions/:id/moderate', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const body = await c.req.json() as { status: 'draft' | 'pending' | 'published' | 'rejected'; note?: string }
    if (!['draft', 'pending', 'published', 'rejected'].includes(body.status)) throw new ApiError(400, 'INVALID_STATUS', 'Statut invalide.')
    const updated = await moderateFormSubmission(deps, site.id, c.req.param('id'), body.status, body.note)
    if (!updated) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    await emitModerated(deps, site.id, updated)
    return c.json({ ok: true, id: updated?.id, status: updated?.status, moderationStatus: updated?.moderationStatus, computed: updated?.computed ?? {}, targetDocumentId: updated?.targetDocumentId ?? null })
  })
  router.post('/api/v1/admin/sites/:siteSlug/submissions/bulk-moderate', async (c) => {
    await auth.authorize(c, 'site:write')
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const body = z.object({ ids: z.array(z.string().uuid()).min(1).max(100), status: z.enum(['draft','pending','published','rejected']), note: z.string().optional() }).parse(await c.req.json())
    const ids: string[] = []
    for (const id of body.ids) { const updated = await moderateFormSubmission(deps, site.id, id, body.status, body.note); if (updated) { ids.push(id); await emitModerated(deps, site.id, updated) } }
    return c.json({ updatedCount: ids.length, ids, status: body.status })
  })
}
async function emitModerated(deps: FormsRouterDeps, siteId: string, submission: { id: string; formId: string; moderationStatus?: string }): Promise<void> {
  const form = (await deps.store.listForms(siteId)).find((item) => item.id === submission.formId)
  await deps.events?.emit({ type: 'form.moderated', siteId, documentId: submission.id, entityUid: form?.entityUid ?? undefined, payload: { formUid: form?.uid, submissionId: submission.id, moderationStatus: submission.moderationStatus } })
}
