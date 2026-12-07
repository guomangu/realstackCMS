import { createHmac, timingSafeEqual } from 'node:crypto'
export interface EndUserJwtClaims { sub: string; siteId: string; exp: number; [key: string]: unknown }
export function signEndUserJwt(payload: EndUserJwtClaims, secret: string): string {
  const data = Buffer.from(JSON.stringify(payload)).toString('base64url')
  const sig = createHmac('sha256', secret).update(data).digest('base64url')
  return `${data}.${sig}`
}
export function verifyEndUserJwt(raw: string, secret: string, expectedSiteId: string): EndUserJwtClaims | null {
  const parts = raw.split('.')
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null
  const expected = createHmac('sha256', secret).update(parts[0]).digest('base64url')
  if (parts[1].length !== expected.length || !timingSafeEqual(Buffer.from(parts[1]), Buffer.from(expected))) return null
  try {
    const data = JSON.parse(Buffer.from(parts[0], 'base64url').toString()) as EndUserJwtClaims
    return data && typeof data.sub === 'string' && data.siteId === expectedSiteId && Number(data.exp) > Date.now() ? data : null
  } catch { return null }
}
