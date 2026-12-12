import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { createCompositeAuthorizer } from '../src/cms/auth/user-authorizer.js'
import type { TokenStore } from '../src/cms/auth/token-store.js'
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
