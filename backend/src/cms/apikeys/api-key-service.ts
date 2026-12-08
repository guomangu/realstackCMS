import type { ApiKeyStore, SafeApiKey } from './apikey-store.js'
import { hasApiKeyScope, normalizeApiKeyScopes } from './api-key-scopes.js'

export function createApiKeyService(store: ApiKeyStore) {
  return {
    create: (siteId: string, name: string, scopes: string[]) => store.createKey(siteId, name, normalizeApiKeyScopes(scopes)),
    list: (siteId: string) => store.listKeys(siteId),
    revoke: (siteId: string, id: string) => store.revokeKey(siteId, id),
    verify: (secret: string) => store.verifyKey(secret),
    authorize(key: SafeApiKey | null, requiredScope: string) {
      return Boolean(key && !key.revoked && hasApiKeyScope(key.scopes, requiredScope))
    },
    recordUsage: (siteId: string, metric: string, amount: number, periodMonth?: string) => store.recordUsage(siteId, metric, amount, periodMonth),
    usage: (siteId: string, periodMonth?: string) => store.getUsageSummary(siteId, periodMonth),
  }
}
