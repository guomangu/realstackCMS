import { createHmac, timingSafeEqual } from 'node:crypto'
import { resolveEndUserSecret } from '../auth/end-user-secret.js'

export interface PreviewTokenPayload { siteId: string; entityUid: string; documentId: string; exp: number }
const encode = (value: string) => Buffer.from(value).toString('base64url')
const signature = (body: string, secret: string) => createHmac('sha256', secret).update(body).digest('base64url')

export function createPreviewToken(input: Omit<PreviewTokenPayload, 'exp'>, ttlSeconds = 900, secret = resolveEndUserSecret()): string {
  if (!input.siteId || !input.entityUid || !input.documentId) throw new Error('Preview token scope is required')
  const payload = encode(JSON.stringify({ ...input, exp: Math.floor(Date.now() / 1000) + Math.max(1, ttlSeconds) }))
  return `${payload}.${signature(payload, secret)}`
}
export function verifyPreviewToken(token: string, secret = resolveEndUserSecret(), now = Date.now()): PreviewTokenPayload | null {
  const [body, supplied, extra] = token.split('.')
  if (!body || !supplied || extra) return null
  const expected = signature(body, secret)
  const actualBytes = Buffer.from(supplied), expectedBytes = Buffer.from(expected)
  if (actualBytes.length !== expectedBytes.length || !timingSafeEqual(actualBytes, expectedBytes)) return null
  try {
    const value = JSON.parse(Buffer.from(body, 'base64url').toString()) as PreviewTokenPayload
    if (!value.siteId || !value.entityUid || !value.documentId || !Number.isFinite(value.exp) || value.exp <= Math.floor(now / 1000)) return null
    return value
  } catch { return null }
}
