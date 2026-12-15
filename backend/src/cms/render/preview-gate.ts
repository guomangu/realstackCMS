import type { Context } from 'hono'
import { ApiError } from '../../lib/errors.js'
import { tryAuthorize, type Authorizer } from '../auth/authorizer.js'
import { hashToken, safeEqualTokens } from '../auth/session-service.js'
import { isStrongBootstrapToken } from '../auth/bootstrap-security.js'

export function validPreviewSecret(secret?: string): secret is string {
  return Boolean(secret && (process.env.NODE_ENV !== 'production' || isStrongBootstrapToken(secret)))
}

export function assertPreviewToken(c: Context, secret?: string): void {
  const supplied = c.req.header('x-preview-token') ?? ''
  if (!validPreviewSecret(secret) || !safeEqualTokens(hashToken(secret), hashToken(supplied))) {
    throw new ApiError(401, 'PREVIEW_TOKEN_REQUIRED', 'Token de preview requis.')
  }
}

/** Gate du mode preview authentifié (D10) : `x-preview-token` valide OU acteur `content:read`. */
export async function assertPreviewAllowed(c: Context, auth: Authorizer | undefined, previewToken: string | undefined): Promise<void> {
  try { assertPreviewToken(c, previewToken); return } catch { /* Try an authenticated actor. */ }
  if (!auth || !await tryAuthorize(auth, c, 'content:read')) throw new ApiError(401, 'PREVIEW_TOKEN_REQUIRED', 'Token de preview requis pour sourceMap=1.')
}
