import type { Context, Hono } from 'hono'
import { z } from 'zod'
import { ApiError } from '../../../../lib/errors.js'
import type { Authorizer } from '../../../auth/authorizer.js'
import type { FormsRouterDeps } from './forms-routes.js'
import { computeFormValues, validateSubmissionV2 } from './forms-logic.js'
import { createMappedContent } from './forms-content-creator.js'
import { ownsSubmission } from './forms-moderation.js'
const EditBody = z.object({ data: z.record(z.string(), z.unknown()).optional(), draft: z.boolean().optional() })

export function registerFormEditRoutes(router: Hono, deps: FormsRouterDeps, auth: Authorizer): void {
  router.patch('/api/v1/forms/:siteSlug/:formUid/submissions/:id', async (c) => {
    const site = await deps.sites.findBySlug(c.req.param('siteSlug'))
    if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
    const form = await deps.store.findFormByUid(site.id, c.req.param('formUid'))
    const sub = await deps.store.findSubmissionById(c.req.param('id'))
    if (!form || !sub || sub.formId !== form.id || !(form.accessPolicy as { editOwn?: boolean } | undefined)?.editOwn) throw new ApiError(403, 'FORBIDDEN', 'Modification interdite.')
    const actor = await optionalActor(auth, c)
    if (!ownsSubmission(sub, actor, c.req.header('x-edit-token'))) throw new ApiError(actor || c.req.header('x-edit-token') ? 403 : 401, 'FORBIDDEN', 'Modification interdite.')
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
    const sub = await deps.store.findSubmissionById(c.req.param('id'))
    const form = sub && (await deps.store.listForms(site.id)).find((f) => f.id === sub.formId)
    if (!sub || !form || sub.siteId !== site.id) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    const body = await c.req.json() as { status: 'draft' | 'pending' | 'published' | 'rejected'; note?: string }
    if (!['draft', 'pending', 'published', 'rejected'].includes(body.status)) throw new ApiError(400, 'INVALID_STATUS', 'Statut invalide.')
    let updated = await deps.store.updateSubmission(sub.id, { moderationStatus: body.status })
    if (body.status === 'published' && form.contentMapping && deps.documents && updated) {
      const targetDocumentId = await createMappedContent(deps.documents, form, updated, true)
      updated = await deps.store.updateSubmission(sub.id, { targetDocumentId }) ?? updated
    }
    await deps.events?.emit({ type: 'form.submission.moderated', siteId: site.id, documentId: form.id, payload: { submissionId: sub.id, status: body.status, note: body.note } })
    return c.json({ ok: true, id: updated?.id, status: updated?.status, moderationStatus: updated?.moderationStatus, computed: updated?.computed ?? {}, targetDocumentId: updated?.targetDocumentId ?? null })
  })
}
async function optionalActor(auth: Authorizer, c: Context) {
  if (!c.req.header('authorization') && !c.req.header('cookie')) return null
  try { return await auth.authorize(c, 'site:read') } catch { return null }
}
