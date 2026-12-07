import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsManifestRouter } from '../src/routes/cms-manifest.js'

test('public manifest includes theme, omits drafts, supports ETag and unknown sites', async () => {
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug, name: 'Demo', defaultLocale: 'en', locales: ['en'], themeTokens: {}, siteVariables: { brand: { name: 'Demo' } } } : null }, pages: { listBySite: async () => [{ slug: 'home', path: '/', title: 'Home', pageKind: 'page', status: 'published' }, { slug: 'draft', path: '/draft', title: 'Draft', status: 'draft' }] }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'article', displayName: 'Article', kind: 'collection', pathPattern: '/articles/:slug' }] }) } }
  const router = createCmsManifestRouter(deps)
  router.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  const first = await router.request('/api/v1/render/demo/manifest.json'), body = await first.json() as any
  assert.equal(first.status, 200); assert.ok(body.theme.variables.customVars)
  assert.deepEqual(body.pages.map((page: any) => page.slug), ['home'])
  assert.deepEqual(body.entities.map((entity: any) => entity.uid), ['article'])
  assert.equal((await router.request('/api/v1/render/demo/manifest.json', { headers: { 'if-none-match': first.headers.get('etag')! } })).status, 304)
  assert.equal((await router.request('/api/v1/render/missing/manifest.json')).status, 404)
})
