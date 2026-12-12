import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import type { TokenStore } from '../src/cms/auth/token-store.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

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
