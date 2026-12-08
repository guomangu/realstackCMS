import test from 'node:test'
import assert from 'node:assert/strict'
import { setup, BOOTSTRAP } from './cms-ai-blueprint.support.js'

test('preset compilation and MCP tool stay compact', async () => {
  const { app } = await setup(), headers = { authorization: `Bearer ${BOOTSTRAP}`, 'content-type': 'application/json' }
  const compiled = await app.request('/api/v1/ai/site-presets/compile', { method: 'POST', headers, body: JSON.stringify({ name: 'Tiny', slug: 'tiny', preset: 'blog', dryRun: true }) })
  assert.equal(compiled.status, 200)
  const body = await compiled.json() as any
  assert.equal(body.dryRun, true)
  assert.equal(body.request.blueprint.site.slug, 'tiny')
  assert.ok(body.request.blueprint.entityTypes.length > 0)
  assert.equal(body.request.blueprint.entityTypes[0].uid, 'article')
  assert.equal(body.request.blueprint.seedDocuments.length, 3)
  const mcp = await app.request('/api/v1/ai/mcp', { method: 'POST', headers, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name: 'cms_preset_compile', arguments: { preset: 'blog', slug: 'tiny', name: 'Tiny' } } }) })
  assert.equal(mcp.status, 200)
  const rpc = await mcp.json() as any
  assert.equal(JSON.parse(rpc.result.content[0].text).request.blueprint.entityTypes[0].uid, 'article')
})

test('public llms output excludes draft pages', async () => {
  const { app, stores, pres } = await setup()
  await stores.sites.create({ slug: 'public-site', name: 'Public Site', status: 'published' } as any)
  const site = await stores.sites.findBySlug('public-site')
  assert.ok(site)
  await pres.pages.upsert(site!.id, null, { slug: 'live', path: '/live', title: 'Live', status: 'published' })
  await pres.pages.upsert(site!.id, null, { slug: 'draft', path: '/draft', title: 'Draft Secret', status: 'draft' })
  const response = await app.request('/api/v1/render/public-site/llms.txt'), text = await response.text()
  assert.equal(response.status, 200)
  assert.match(text, /Live/)
  assert.doesNotMatch(text, /Draft Secret/)
  assert.equal((await app.request('/api/v1/render/public-site/ai-manifest.json')).status, 200)
  await stores.sites.create({ slug: 'unpublished', name: 'Unpublished', status: 'draft' } as any)
  assert.equal((await app.request('/api/v1/render/unpublished/llms.txt')).status, 404)
  assert.equal((await app.request('/api/v1/render/unpublished/ai-manifest.json')).status, 404)
})
