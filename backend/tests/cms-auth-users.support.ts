import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createMemoryAuthStore } from './helpers/memory-auth-store.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createTestHasher } from '../src/cms/auth/password-hasher.js'
import { createUserAuthorizer, createCompositeAuthorizer } from '../src/cms/auth/user-authorizer.js'
import { createSession, hashToken, refreshSession, revokeByAccessToken } from '../src/cms/auth/session-service.js'
import { applyFieldRules, assertFieldsWritable, rowAllowed } from '../src/cms/auth/field-row-rules.js'
import { createOidcState, verifyOidcState, buildAuthorizationUrl, type OidcDiscovery } from '../src/cms/auth/oidc-client.js'
import { createMemoryRateLimiter } from '../src/lib/rate-limit.js'
import { ApiError } from '../src/lib/errors.js'

function buildApp() {
  const users = createMemoryAuthStore()
  const m = createMemoryStores()
  const hasher = createTestHasher()
  const app = createApp({
    auth: { users, sites: m.sites, hasher, rateLimiter: createMemoryRateLimiter({ windowMs: 60_000, max: 100 }) },
  })
  return { app, users, sites: m.sites, hasher }
}

const post = (app: ReturnType<typeof buildApp>['app'], path: string, body: unknown, headers: Record<string, string> = {}) =>
  app.request(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) })
export { assert, describe, it, createApp, createMemoryAuthStore, createMemoryStores, createTestHasher, createUserAuthorizer, createCompositeAuthorizer, createSession, hashToken, refreshSession, revokeByAccessToken, applyFieldRules, assertFieldsWritable, rowAllowed, createOidcState, verifyOidcState, buildAuthorizationUrl, OidcDiscovery, createMemoryRateLimiter, ApiError, buildApp, post }
