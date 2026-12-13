import type { APIRequestContext } from '@playwright/test'
import { API, apiFetch } from './helpers'

export const P52_AGENT_SCOPES = [
  'ai:read', 'schema:read', 'schema:write',
  'media:read', 'media:write', 'content:read', 'content:write',
  'content:publish', 'blueprint:apply',
]

export interface P52Token {
  id: string
  token: string
  scopes: string[]
  allowedSiteIds?: string[] | null
}

export async function issueP52Token(name: string, scopes: string[], allowedSiteIds?: string[]) {
  const expiresAt = new Date(Date.now() + 5 * 60_000).toISOString()
  const result = await apiFetch('/api/v1/admin/tokens', {
    method: 'POST',
    body: JSON.stringify({ name, scopes, allowedSiteIds, expiresAt, actorKind: 'service' }),
  })
  if (result.status() !== 201) throw new Error(`P52 token issuance failed: ${result.status()}`)
  const token = await result.json() as P52Token
  if (!token.id || !token.token) throw new Error('P52 token response is incomplete.')
  return token
}

export async function revokeP52Token(id: string) {
  const result = await apiFetch(`/api/v1/admin/tokens/${id}`, { method: 'DELETE' })
  if (result.status() !== 200) throw new Error(`P52 token revocation failed: ${result.status()}`)
}

export function p52Request(
  request: APIRequestContext,
  token: string,
  path: string,
  method = 'GET',
  data?: unknown,
  headers: Record<string, string> = {},
) {
  return request.fetch(`${API}${path}`, {
    method,
    headers: { authorization: `Bearer ${token}`, ...headers },
    ...(data === undefined ? {} : { data }),
  })
}

export async function responseErrorCode(response: Awaited<ReturnType<typeof p52Request>>) {
  const payload = await response.json().catch(() => ({})) as { error?: { code?: string }; code?: string }
  return payload.error?.code ?? payload.code
}
