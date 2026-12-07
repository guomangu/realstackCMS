import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsRenderSearchRouter } from '../src/routes/cms-render-search.js'
import { createCmsPublicTypesRouter } from '../src/routes/cms-public-types.js'

test('search sorts by likes/recent, rejects invalid sort, and public types are exposed', async () => {
  const site = { id: 's1', slug: 'demo' }, entity: any = { uid: 'post', displayName: 'Post', kind: 'collection', pathPattern: '/posts/:slug', fields: [{ name: 'title', fieldType: 'string' }, { name: 'body', fieldType: 'text' }, { name: 'likes', fieldType: 'number' }] }
  const docs = [
    { id: 'low', slug: 'needle-low', status: 'published', createdAt: '2024-01-01', updatedAt: '2024-02-01', data: { title: 'needle low', likes: 1 } },
    { id: 'high', slug: 'needle-high', status: 'published', createdAt: '2024-03-01', data: { title: 'needle high' }, reactions: { likes: 9 } },
    { id: 'draft', slug: 'needle-draft', status: 'draft', updatedAt: '2025-01-01', data: { title: 'needle draft', likes: 100 } },
  ]
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null }, registry: { getSchema: async () => ({ entityTypes: [entity] }) }, service: { documents: () => ({ findMany: async () => ({ items: docs }) }) } }
  const search = createCmsRenderSearchRouter(deps); search.onError((e, c) => c.json({ error: e.code }, e.status ?? 500))
  assert.equal((await (await search.request('/api/v1/render/demo/search?q=needle&sort=likes')).json() as any).items[0].id, 'high')
  assert.equal((await (await search.request('/api/v1/render/demo/search?q=needle&sort=recent')).json() as any).items[0].id, 'high')
  const invalid = await search.request('/api/v1/render/demo/search?q=needle&sort=wrong')
  assert.equal(invalid.status, 400); assert.deepEqual(await invalid.json(), { error: 'INVALID_SORT' })
  const types = createCmsPublicTypesRouter(deps); types.onError((e, c) => c.json({ error: e.code }, e.status ?? 500))
  assert.deepEqual((await (await types.request('/api/v1/render/demo/types')).json() as any).items, [{ uid: 'post', displayName: 'Post', kind: 'collection', pathPattern: '/posts/:slug' }])
  assert.equal((await types.request('/api/v1/render/missing/types')).status, 404)
})
