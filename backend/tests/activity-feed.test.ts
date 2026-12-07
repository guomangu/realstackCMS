import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsActivityRouter } from '../src/routes/cms-activity.js'

test('activity is chronological, kind-filtered, limited, and published-only', async () => {
  const fields = ['title', 'body', 'author'].map((name) => ({ name, public: true }))
  const records: Record<string, any[]> = { post: [{ id: 'old', slug: 'old', status: 'published', createdAt: '2024-01-01', data: { title: 'Old' } }, { id: 'draft', status: 'draft', createdAt: '2025-01-01', data: { title: 'Draft' } }], 'wiki-page': [{ id: 'wiki', slug: 'wiki', status: 'published', createdAt: '2024-02-01', data: { title: 'Wiki' } }], comment: [{ id: 'comment', slug: 'comment', status: 'published', createdAt: '2024-03-01', data: { title: 'Comment' } }] }
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: Object.keys(records).map((uid) => ({ uid, fields })) }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: records[uid] }) }) } }
  const router = createCmsActivityRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/activity'), items = (await response.json() as any).items
  assert.deepEqual(items.map((item: any) => item.id), ['comment', 'wiki', 'old'])
  assert.deepEqual((await (await router.request('/api/v1/render/demo/activity?kind=wiki')).json() as any).items.map((item: any) => item.id), ['wiki'])
  assert.equal((await (await router.request('/api/v1/render/demo/activity?limit=0')).json() as any).items.length, 1)
  assert.equal((await router.request('/api/v1/render/demo/activity?kind=bad')).status, 400)
  assert.equal((await router.request('/api/v1/render/missing/activity')).status, 404)
})
