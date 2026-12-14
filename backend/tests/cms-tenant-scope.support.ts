import type { SiteStore } from '../src/cms/admin/site-store.js'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import type { TokenRecord, TokenStore } from '../src/cms/auth/token-store.js'
import { generateToken } from '../src/cms/auth/token-service.js'

export function createScopedTokenAuth(scopes: string[]) {
  const generated = generateToken(), allowedSiteIds: string[] = []
  let sites: Pick<SiteStore, 'findBySlug'> | undefined
  const record: TokenRecord = { id: 'p65-token-a', name: 'P65 tenant A', prefix: generated.prefix, hash: generated.hash, actorKind: 'ai', scopes, allowedSiteIds, rateLimitRpm: 120, expiresAt: null, revokedAt: null, kind: 'api', description: '' }
  const tokens = { findByPrefix: async (prefix: string) => prefix === record.prefix ? record : null, touchLastUsed: async () => {} } as unknown as TokenStore
  const authorizer = createTokenAuthorizer({ tokens, sites: { findBySlug: async (slug) => await sites?.findBySlug(slug) ?? null } })
  return { token: generated.plaintext, allowedSiteIds, authorizer, setSites: (value: Pick<SiteStore, 'findBySlug'>) => { sites = value } }
}
