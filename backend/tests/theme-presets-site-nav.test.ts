import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createCmsNavigationRouter } from '../src/routes/cms-navigation.js'
import { createAdminSiteThemeRouter } from '../src/routes/cms-admin-site-theme.js'

const onError = (error: any, c: any) => c.json({ error: error.message }, error.status ?? (error.issues ? 400 : 500))
test('public navigation lists only published navigable pages in stable order', async () => {
  const site = { id: 's1', slug: 'demo', name: 'Demo' }, pages = [{ slug: 'guide', title: 'Guide', path: '/guides', status: 'published' }, { slug: 'home', title: 'Home', path: '/', status: 'published' }, { slug: 'draft', path: '/draft', status: 'draft' }, { slug: 'template', path: '/template', pageKind: 'template', status: 'published' }, { slug: 'bad', path: 'relative', status: 'published' }]
  const router = createCmsNavigationRouter({ sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null }, pages: { listBySite: async () => pages } } as any)
  router.onError(onError)
  const response = await router.request('/api/v1/render/demo/navigation'), body = await response.json() as any
  assert.deepEqual(body.items.map((item: any) => item.slug), ['home', 'guide']); assert.equal(body.items[0].href, '/s/demo')
  assert.equal((await router.request('/api/v1/render/missing/navigation')).status, 404)
})

test('site theme export/import round-trips and rejects unsafe protocols', async () => {
  const site: any = { id: 's1', slug: 'demo', themeTokens: {}, siteVariables: {} }
  const sites: any = { findBySlug: async (slug: string) => slug === 'demo' ? site : null, update: async (_id: string, patch: any) => Object.assign(site, patch) }
  const router = createAdminSiteThemeRouter({ sites, authorizer: { authorize: async () => {} } } as any); router.onError(onError)
  const exported = await router.request('/api/v1/admin/sites/demo/theme/export')
  assert.equal(exported.status, 200); assert.equal((await exported.json() as any).version, 1)
  const imported = await router.request('/api/v1/admin/sites/demo/theme/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ version: 1, theme: { mode: 'light', colors: { accent: '#123456' }, variables: { logoUrl: 'https://example.test/logo.png' } } }) })
  assert.equal(imported.status, 200); assert.equal((await imported.json() as any).theme.mode, 'light')
  const invalid = await router.request('/api/v1/admin/sites/demo/theme/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ theme: { variables: { logoUrl: 'javascript:alert(1)' } } }) })
  assert.equal(invalid.status, 400)
})
