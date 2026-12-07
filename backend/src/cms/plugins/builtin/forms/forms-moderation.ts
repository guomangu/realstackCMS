import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { ApiError } from '../../../../lib/errors.js'
import type { ActorContext } from '../../../auth/authorizer.js'
import type { FormDef, Submission } from './forms-types.js'
import type { FormStore } from './forms-types.js'
import { createMappedContent } from './forms-content-creator.js'
import type { EventBus } from '../../../events/event-bus.js'

export function editToken(): { token: string; hash: string } {
  const token = randomBytes(24).toString('base64url')
  return { token, hash: createHash('sha256').update(token).digest('hex') }
}
export function ownsSubmission(submission: Submission, actor: ActorContext | null, token: string | undefined): boolean {
  if (actor?.type === 'user' && submission.ownerUserId === actor.id) return true
  if (!token || !submission.editTokenHash) return false
  const hash = createHash('sha256').update(token).digest('hex')
  return timingSafeEqual(Buffer.from(hash), Buffer.from(submission.editTokenHash))
}
export function assertSubmitAccess(form: FormDef, actor: ActorContext | null, callerRole?: string): void {
  const policy = form.accessPolicy as { submitRole?: string; allowedRoles?: string[] } | undefined
  const role = policy?.submitRole ?? 'public'
  if ((role === 'authenticated' || role === 'roles') && !actor) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentification requise.')
  if (role === 'roles' && !policy?.allowedRoles?.some((r) => callerRole === r || actor?.scopes.includes(r) || actor?.type === r)) throw new ApiError(403, 'FORBIDDEN', 'Accès interdit.')
}
export async function moderateFormSubmission(deps: { store: FormStore; documents?: Parameters<typeof createMappedContent>[0]; events?: EventBus }, siteId: string, id: string, status: 'draft' | 'pending' | 'published' | 'rejected', note?: string): Promise<Submission | null> {
  const sub = await deps.store.findSubmissionById(id)
  if (!sub || sub.siteId !== siteId) return null
  const form = (await deps.store.listForms(siteId)).find((f) => f.id === sub.formId)
  if (!form) return null
  let updated = await deps.store.updateSubmission(id, { moderationStatus: status })
  if (status === 'published' && form.contentMapping && deps.documents && updated) {
    const targetDocumentId = await createMappedContent(deps.documents, form, updated, true)
    updated = await deps.store.updateSubmission(id, { targetDocumentId }) ?? updated
  }
  await deps.events?.emit({ type: 'form.submission.moderated', siteId, documentId: form.id, payload: { submissionId: id, status, note } })
  return updated
}
