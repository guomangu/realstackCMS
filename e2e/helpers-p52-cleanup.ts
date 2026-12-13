import type { APIRequestContext } from '@playwright/test'
import { issueP52Token, p52Request, revokeP52Token } from './helpers-p52-token-api'

type Credential = { id: string; token: string }
type CleanupTarget = { slug?: string; siteId?: string; author?: { id: string }; otherAuthor?: { id: string }; visitor?: { id: string }; postId?: string; mediaId?: string }
export async function assertP52Status(response: { status(): number }, expected: number, label: string) {
  if (response.status() !== expected) throw new Error(`${label}: expected HTTP ${expected}, received ${response.status()}`)
}
export async function revokeP52AndAssert401(request: APIRequestContext, credential: Credential, path: string, method: string, data?: unknown) {
  await revokeP52Token(credential.id)
  await assertP52Status(await p52Request(request, credential.token, path, method, data), 401, 'revoked token')
}
async function attempt(errors: unknown[], action: () => Promise<void>) {
  try { await action() } catch (error) { errors.push(error) }
}
export async function cleanupP52Instagram(request: APIRequestContext, demo: CleanupTarget) {
  if (!demo.siteId || !demo.slug || !/^p52-instagram-[a-z0-9-]+$/.test(demo.slug)) return
  const token = await issueP52Token(`P52 cleanup ${demo.slug}`, ['site:write', 'content:write', 'media:write'], [demo.siteId])
  const errors: unknown[] = [], remove = async (path: string, label: string) => assertP52Status(await p52Request(request, token.token, path, 'DELETE'), 200, label)
  for (const id of [demo.author?.id, demo.otherAuthor?.id, demo.visitor?.id]) if (id) await attempt(errors, () => remove(`/api/v1/admin/sites/${demo.slug}/end-users/${id}`, 'end-user cleanup'))
  if (demo.postId) await attempt(errors, () => remove(`/api/v1/cms/${demo.slug}/post/${demo.postId}`, 'post cleanup'))
  if (demo.mediaId) await attempt(errors, () => remove(`/api/v1/cms/${demo.slug}/media/${demo.mediaId}`, 'media cleanup'))
  await attempt(errors, () => remove(`/api/v1/admin/sites/${demo.slug}`, 'site cleanup'))
  await attempt(errors, () => revokeP52AndAssert401(request, token, `/api/v1/admin/sites/${demo.slug}`, 'DELETE'))
  if (errors.length) throw new AggregateError(errors, 'P52 cleanup or token revocation failed.')
}
