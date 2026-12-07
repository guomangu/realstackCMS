import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsNeighborsRouter } from '../src/routes/cms-neighbors.js'

test('neighbors follow order then createdAt, exclude drafts, and return boundary nulls', async () => {
  const fields = ['title', 'order', 'secret'].map((name) => ({ name, public: true }))
  const records = [
    { id: 'later', slug: 'later', status: 'published', createdAt: '2024-02-01', data: { title: 'Later', order: 1, secret: 'private' } },
    { id: 'first', slug: 'first', status: 'published', createdAt: '2024-01-01', data: { title: 'First', order: 1 } },
    { id: 'last', slug: 'last', status: 'published', createdAt: '2024-01-01', data: { title: 'Last', order: 2 } },
    { id: 'draft', slug: 'draft', status: 'draft', createdAt: '2023-01-01', data: { title: 'Draft', order: 0 } },
  ]
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields }] }) }, service: { documents: () => ({ findMany: async () => ({ items: records }) }) } }
  const router = createCmsNeighborsRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const middle = await router.request('/api/v1/render/demo/neighbors/post/later'), body = await middle.json() as any
  assert.equal(body.prev.slug, 'first'); assert.equal(body.next.slug, 'last'); assert.equal('secret' in body.prev, false)
  const first = await (await router.request('/api/v1/render/demo/neighbors/post/first')).json() as any
  const last = await (await router.request('/api/v1/render/demo/neighbors/post/last')).json() as any
  assert.equal(first.prev, null); assert.equal(last.next, null)
})

test('neighbors return 404 for missing site, entity, and slug', async () => {
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [] }) }, service: {} }
  const router = createCmsNeighborsRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  assert.equal((await router.request('/api/v1/render/missing/neighbors/post/a')).status, 404)
  assert.equal((await router.request('/api/v1/render/demo/neighbors/post/a')).status, 404)
  deps.registry.getSchema = async () => ({ entityTypes: [{ uid: 'post', fields: [] }] })
  deps.service.documents = () => ({ findMany: async () => ({ items: [] }) })
  assert.equal((await router.request('/api/v1/render/demo/neighbors/post/a')).status, 404)
})
