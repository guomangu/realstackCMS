import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsSiteHealthRouter } from '../src/routes/cms-site-health.js'
import { ApiError } from '../src/lib/errors.js'

const onError = (error: any, c: any) => c.json({ error: error.code ?? error.message }, error.status ?? 500)
test('site health requires site:read and reports safe metrics', async () => {
  const site: any = { id: 's1', slug: 'demo', name: 'Demo', themeTokens: {}, siteVariables: {} }, scopes: string[] = []
  const router = createCmsSiteHealthRouter({ sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post' }, { uid: 'wiki-page' }] }) }, service: { documents: (_id: string, uid: string) => ({ findMany: async () => ({ items: uid === 'post' ? [{ status: 'published' }, { status: 'draft' }] : [{ status: 'published' }] }) }) }, pages: { listBySite: async () => [{ status: 'published' }, { status: 'draft' }] }, forms: { listForms: async () => [{ uid: 'a' }, { uid: 'b' }] }, webhooks: { listBySite: async () => [{ id: 'w' }] }, authorizer: { authorize: async (_c: any, scope: string) => { scopes.push(scope) } } } as any)
  router.onError(onError)
  const response = await router.request('/api/v1/admin/sites/demo/health'), body = await response.json() as any
  assert.equal(response.status, 200); assert.deepEqual(scopes, ['site:read']); assert.equal(body.healthy, true)
  assert.deepEqual(body.checks, { entitiesCount: 2, formsCount: 2, publishedPagesCount: 1, draftPagesCount: 1, publishedDocsCount: 2, webhooksCount: 1, themeMode: 'dark', contrastRatio: 16.3, wcagAA: true })
  assert.equal((await router.request('/api/v1/admin/sites/missing/health')).status, 404)
})

test('site health propagates 401 and 403 authorization failures', async () => {
  for (const status of [401, 403]) {
    const router = createCmsSiteHealthRouter({ sites: {} as any, authorizer: { authorize: async (_c: any, scope: string) => { assert.equal(scope, 'site:read'); throw new ApiError(status, 'DENIED', 'denied') } } } as any)
    router.onError(onError)
    assert.equal((await router.request('/api/v1/admin/sites/demo/health')).status, status)
  }
})
