import type { McpDeps } from './cms-mcp-handler.js'
import { ApiError } from '../lib/errors.js'
import { z } from 'zod'
import { moderateFormSubmission } from '../cms/plugins/builtin/forms/forms-moderation.js'

export async function callFormsMcp(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!deps.forms) throw new ApiError(501, 'FORMS_DISABLED', 'Store de formulaires non branché.')
  const site = await deps.sites.findBySlug(String(args.siteSlug ?? ''))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  if (name === 'cms_list_forms') return { items: await deps.forms.listForms(site.id) }
  if (name === 'cms_upsert_form') {
    const form = args.form && typeof args.form === 'object' ? args.form as Record<string, unknown> : args
    return deps.forms.upsertForm({ ...form, siteId: site.id } as never)
  }
  if (name === 'cms_bulk_moderate_submissions') {
    const body = z.object({ ids: z.array(z.string().uuid()).min(1).max(100), status: z.enum(['draft','pending','published','rejected']), note: z.string().optional() }).parse(args)
    const ids: string[] = []
    for (const id of body.ids) if (await moderateFormSubmission({ store: deps.forms, documents: deps.documents, events: deps.events }, site.id, id, body.status, body.note)) ids.push(id)
    return { updatedCount: ids.length, ids, status: body.status }
  }
  if (name === 'cms_moderate_form_submission') {
    const submission = await deps.forms.findSubmissionById(String(args.submissionId))
    const form = submission && (await deps.forms.listForms(site.id)).find((item) => item.id === submission.formId)
    if (!submission || !form || submission.siteId !== site.id) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    const status = String(args.status)
    if (!['draft', 'pending', 'published', 'rejected'].includes(status)) throw new ApiError(400, 'INVALID_STATUS', 'Statut invalide.')
    const updated = await moderateFormSubmission({ store: deps.forms, documents: deps.documents, events: deps.events }, site.id, submission.id, status as 'draft' | 'pending' | 'published' | 'rejected')
    if (!updated) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    return { id: updated.id, status: updated.status, moderationStatus: updated.moderationStatus, computed: updated.computed ?? {}, targetDocumentId: updated.targetDocumentId ?? null }
  }
  throw new ApiError(400, 'UNKNOWN_TOOL', `Outil inconnu : ${name}`)
}
