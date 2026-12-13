import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { generateToken } from '../src/cms/auth/token-service.js'
import { createCompositeAuthorizer } from '../src/cms/auth/user-authorizer.js'
import type { TokenRecord, TokenStore } from '../src/cms/auth/token-store.js'
import { ApiError, registerErrorHandlers } from '../src/lib/errors.js'

test('bootstrap token enforces site header mismatch and accepts matching site', async () => {
  const token = 'bootstrap-site-test-token'
  const authorizer = createTokenAuthorizer({ tokens: { findByPrefix: async () => null } as unknown as TokenStore, bootstrapToken: token })
  const app = new Hono()
  app.get('/api/v1/admin/sites/:siteSlug/pages', async (c) => {
    await authorizer.authorize(c, 'site:read')
    return c.json({ ok: true })
  })
  registerErrorHandlers(app)

  const mismatch = await app.request('/api/v1/admin/sites/site-a/pages', { headers: { authorization: `Bearer ${token}`, 'X-Site-Slug': 'site-b' } })
  assert.equal(mismatch.status, 403)
  assert.equal(((await mismatch.json()) as { error: { code: string } }).error.code, 'SITE_MISMATCH')
  const matching = await app.request('/api/v1/admin/sites/site-a/pages', { headers: { authorization: `Bearer ${token}`, 'X-Site-Slug': 'site-a' } })
  assert.equal(matching.status, 200)
})

test('composite authorizer propagates bootstrap site denial but falls back on 401', async () => {
  const token = 'bootstrap-composite-test-token'
  const tokens = createTokenAuthorizer({ tokens: { findByPrefix: async () => null } as unknown as TokenStore, bootstrapToken: token })
  let fallbackCalls = 0
  const sessions = { authorize: async () => { fallbackCalls++; throw new ApiError(401, 'SESSION_INVALID', 'Session invalide.') } }
  const composite = createCompositeAuthorizer([tokens, sessions])
  const app = new Hono()
  app.get('/api/v1/admin/sites/:siteSlug/pages', async (c) => {
    const actor = await composite.authorize(c, 'site:read')
    return c.json({ actor: actor.id })
  })
  registerErrorHandlers(app)

  const mismatch = await app.request('/api/v1/admin/sites/site-a/pages', { headers: { authorization: `Bearer ${token}`, 'X-Site-Slug': 'site-b' } })
  assert.equal(mismatch.status, 403)
  assert.equal(fallbackCalls, 0)
  const invalid = await app.request('/api/v1/admin/sites/site-a/pages', { headers: { authorization: 'Bearer invalid-token' } })
  assert.equal(invalid.status, 401)
  assert.equal(fallbackCalls, 1)
  const matching = await app.request('/api/v1/admin/sites/site-a/pages', { headers: { authorization: `Bearer ${token}`, 'X-Site-Slug': 'site-a' } })
  assert.equal(matching.status, 200)
  assert.equal(fallbackCalls, 1)
})

test('token allowedSiteIds resolve the route slug to the canonical site ID', async () => {
  const generated = generateToken(), allowedId = 'c3e6ab17-29fc-49bd-a192-43b64977fc09'
  const record: TokenRecord = { id: 'token-id', name: 'scoped', prefix: generated.prefix, hash: generated.hash, actorKind: 'ai', scopes: ['site:read'], allowedSiteIds: [allowedId], rateLimitRpm: 120, expiresAt: null, revokedAt: null, kind: 'api', description: '' }
  const authorizer = createTokenAuthorizer({
    tokens: { findByPrefix: async (prefix) => prefix === generated.prefix ? record : null, touchLastUsed: async () => {} } as unknown as TokenStore,
    sites: { findBySlug: async (slug) => slug === 'allowed-site' ? { id: allowedId } as never : slug === 'other-site' ? { id: '48dfcc9c-9e90-4d3e-80f8-e8c1eaa8df77' } as never : null },
  })
  const app = new Hono()
  app.get('/api/v1/admin/sites/:siteSlug/pages', async (c) => { await authorizer.authorize(c, 'site:read'); return c.json({ ok: true }) })
  registerErrorHandlers(app)
  const headers = { authorization: `Bearer ${generated.plaintext}` }

  assert.equal((await app.request('/api/v1/admin/sites/allowed-site/pages', { headers })).status, 200)
  for (const slug of ['other-site', 'unknown-site']) {
    const denied = await app.request(`/api/v1/admin/sites/${slug}/pages`, { headers })
    assert.equal(denied.status, 403)
    assert.equal(((await denied.json()) as { error: { code: string } }).error.code, 'SITE_NOT_ALLOWED')
  }
})

test('service and personal token kinds map to document-compatible actor types', async () => {
  const records = new Map<string, TokenRecord>()
  const authorizer = createTokenAuthorizer({ tokens: { findByPrefix: async (prefix) => records.get(prefix) ?? null, touchLastUsed: async () => {} } as unknown as TokenStore })
  const app = new Hono()
  app.get('/', async (c) => c.json({ type: (await authorizer.authorize(c, 'site:read')).type }))
  registerErrorHandlers(app)
  for (const [actorKind, expected] of [['service', 'system'], ['personal', 'user']] as const) {
    const generated = generateToken()
    records.set(generated.prefix, { id: actorKind, name: actorKind, prefix: generated.prefix, hash: generated.hash, actorKind, scopes: ['site:read'], allowedSiteIds: null, rateLimitRpm: 120, expiresAt: null, revokedAt: null, kind: 'api', description: '' })
    const response = await app.request('/', { headers: { authorization: `Bearer ${generated.plaintext}` } })
    const body = await response.json() as { type: string }
    assert.equal(body.type, expected)
    assert.ok(['user', 'ai', 'harvester', 'system'].includes(body.type))
  }
})
