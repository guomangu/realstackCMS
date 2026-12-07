import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerCmsShareRoutes } from '../src/routes/cms-share.js'
import { BUILTIN_COMPONENTS } from '../src/cms/canvas/builtin-components.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'

test('share metadata builds normalized share and canonical URLs', async () => {
  const app = new Hono(), sites: any = { findBySlug: async (slug: string) => slug === 'demo' ? { slug, name: 'Demo site', domain: 'example.test' } : null }
  registerCmsShareRoutes(app, { sites } as any); app.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  const response = await app.request('/api/v1/render/demo/share-meta?path=/guides/intro&title=Guide'), body = await response.json() as any
  assert.equal(response.status, 200); assert.equal(body.title, 'Guide'); assert.equal(body.sharePath, '/s/demo/guides/intro')
  assert.equal(body.canonicalUrl, 'https://example.test/guides/intro'); assert.equal(body.manifestUrl, '/api/v1/render/demo/manifest.json')
  assert.equal((await app.request('/api/v1/render/missing/share-meta')).status, 404)
})

test('SSR renders HTML for every registered builtin component', () => {
  for (const builtin of BUILTIN_COMPONENTS) {
    const html = renderCanvasNodes([{ component: builtin.uid, props: { title: builtin.name, text: builtin.name }, slots: { items: [], actions: [], itemTemplate: [] } } as any], 'demo')
    assert.equal(typeof html, 'string', builtin.uid); assert.ok(html.length > 0, builtin.uid)
  }
})
