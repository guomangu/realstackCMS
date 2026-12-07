import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsTrendingRouter } from '../src/routes/cms-trending.js'
import { summarizePublicDoc } from '../src/cms/documents/public-doc-summary.js'

const entity = { uid: 'post', mainField: 'title', pathPattern: '/posts/:slug', fields: ['title', 'body', 'likes', 'pinned', 'author'].map((name) => ({ name, public: true })) }
test('public summaries redact and provide shared metadata', () => {
  const summary = summarizePublicDoc({ id: '1', slug: 'hello', status: 'published', createdAt: '2024-01-01', data: { title: 'Hello', body: 'x'.repeat(200), likes: 3, author: ' Alice ', secret: 'private', pinned: true } }, { ...entity, fields: entity.fields.filter((f) => f.name !== 'pinned') })
  assert.equal(summary.excerpt.length, 180); assert.equal(summary.url, '/posts/hello'); assert.equal(summary.likes, 3)
  assert.equal(summary.author, 'Alice'); assert.equal(summary.pinned, true); assert.equal('secret' in summary.data, false)
})

test('trending filters, ranks, excludes drafts, and returns scoped 404s', async () => {
  const docs = { post: [{ id: 'liked', slug: 'liked', status: 'published', createdAt: '2024-01-01', data: { title: 'Liked', likes: 20 } }, { id: 'pinned', slug: 'pin', status: 'published', createdAt: '2023-01-01', data: { title: 'Pinned', pinned: true } }, { id: 'draft', slug: 'draft', status: 'draft', data: { title: 'Draft' } }], wiki: [{ id: 'wiki', slug: 'wiki', status: 'published', data: { title: 'Wiki' } }], comment: [{ id: 'comment', slug: 'comment', status: 'published', data: {} }] }
  const entities = [entity, { ...entity, uid: 'wiki-page' }, { ...entity, uid: 'comment' }]
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: entities }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: docs[uid === 'wiki-page' ? 'wiki' : uid as keyof typeof docs] }) }) } }
  const router = createCmsTrendingRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/trending?limit=1'), body = await response.json() as any
  assert.equal(body.items[0].id, 'pinned')
  const selected = await router.request('/api/v1/render/demo/trending?entity=wiki-page&limit=5')
  assert.deepEqual((await selected.json() as any).items.map((item: any) => item.id), ['wiki'])
  assert.equal((await router.request('/api/v1/render/missing/trending')).status, 404)
  assert.equal((await router.request('/api/v1/render/demo/trending?entity=bad')).status, 404)
})
