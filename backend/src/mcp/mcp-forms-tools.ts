import type { McpDeps } from './cms-mcp-handler.js'
import { ApiError } from '../lib/errors.js'
import { createMappedContent } from '../cms/plugins/builtin/forms/forms-content-creator.js'

export async function callFormsMcp(deps: McpDeps, name: string, args: Record<string, unknown>): Promise<unknown> {
  if (!deps.forms) throw new ApiError(501, 'FORMS_DISABLED', 'Store de formulaires non branché.')
  const site = await deps.sites.findBySlug(String(args.siteSlug ?? ''))
  if (!site) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
  if (name === 'cms_list_forms') return { items: await deps.forms.listForms(site.id) }
  if (name === 'cms_upsert_form') {
    const form = args.form && typeof args.form === 'object' ? args.form as Record<string, unknown> : args
    return deps.forms.upsertForm({ ...form, siteId: site.id } as never)
  }
  if (name === 'cms_moderate_form_submission') {
    const submission = await deps.forms.findSubmissionById(String(args.submissionId))
    const form = submission && (await deps.forms.listForms(site.id)).find((item) => item.id === submission.formId)
    if (!submission || !form || submission.siteId !== site.id) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    const status = String(args.status)
    if (!['draft', 'pending', 'published', 'rejected'].includes(status)) throw new ApiError(400, 'INVALID_STATUS', 'Statut invalide.')
    let updated = await deps.forms.updateSubmission(submission.id, { moderationStatus: status })
    if (status === 'published' && form.contentMapping && updated) {
      const targetDocumentId = await createMappedContent(deps.documents, form, updated, true)
      updated = await deps.forms.updateSubmission(submission.id, { targetDocumentId }) ?? updated
    }
    if (!updated) throw new ApiError(404, 'SUBMISSION_NOT_FOUND', 'Soumission introuvable.')
    return { id: updated.id, status: updated.status, moderationStatus: updated.moderationStatus, computed: updated.computed ?? {}, targetDocumentId: updated.targetDocumentId ?? null }
  }
  throw new ApiError(400, 'UNKNOWN_TOOL', `Outil inconnu : ${name}`)
}
