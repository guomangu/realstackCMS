import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRenderRouter } from '../src/routes/cms-render.js'

test('render/bootstrap modules stay compact', () => {
  for (const file of ['cms-render.ts', 'cms-render-community.ts', '../bootstrap-app-routes.ts', '../bootstrap-admin-routes.ts']) {
    const source = readFileSync(new URL(`../src/routes/${file}`, import.meta.url), 'utf8')
    assert.ok(source.split('\n').length - 1 <= 80, `${file} line limit`)
  }
})

test('core render and community routers mount together', async () => {
  const site: any = { id: 's1', slug: 'demo', status: 'published', name: 'Demo', domain: 'example.test', defaultLocale: 'en', locales: ['en'], themeTokens: {}, siteVariables: {} }
  const router = createRenderRouter({ sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null }, pages: { listBySite: async () => [{ slug: 'home', title: 'Home', path: '/', status: 'published', pageKind: 'page' }] } } as any)
  const nav = await router.request('/api/v1/render/demo/navigation')
  assert.equal(nav.status, 200); assert.equal((await nav.json() as any).items[0].href, '/s/demo')
  const share = await router.request('/api/v1/render/demo/share-meta?path=/guide')
  assert.equal(share.status, 200); assert.equal((await share.json() as any).canonicalUrl, 'https://example.test/guide')
})
