import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'
import { ApiError } from '../../../../lib/errors.js'
import type { ActorContext } from '../../../auth/authorizer.js'
import type { FormDef, Submission } from './forms-types.js'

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
export function assertSubmitAccess(form: FormDef, actor: ActorContext | null): void {
  const policy = form.accessPolicy as { submitRole?: string; allowedRoles?: string[] } | undefined
  const role = policy?.submitRole ?? 'public'
  if ((role === 'authenticated' || role === 'roles') && !actor) throw new ApiError(401, 'AUTH_REQUIRED', 'Authentification requise.')
  if (role === 'roles' && !policy?.allowedRoles?.some((r) => actor?.scopes.includes(r) || actor?.type === r)) throw new ApiError(403, 'FORBIDDEN', 'Accès interdit.')
}
