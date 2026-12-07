import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsContributorsRouter } from '../src/routes/cms-contributors.js'

test('contributors aggregate public post and wiki activity, clamp limits, and exclude drafts', async () => {
  const fields = ['author', 'contributors', 'likes', 'title'].map((name) => ({ name, public: true }))
  const data: Record<string, any[]> = { post: [{ status: 'published', data: { author: 'Alice', contributors: 'Bob, ALICE', likes: 3 } }, { status: 'draft', data: { author: 'DraftUser', likes: 100 } }], 'wiki-page': [{ status: 'published', data: { contributors: ['Bob'], likes: 2 } }] }
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields }, { uid: 'wiki-page', fields }, { uid: 'comment', fields }] }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: data[uid] ?? [{ status: 'published', data: { author: 'Commenter' } }] }) }) } }
  const router = createCmsContributorsRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/contributors'), items = (await response.json() as any).items
  assert.deepEqual(items.map((item: any) => item.handle), ['bob', 'alice'])
  assert.deepEqual([items[1].displayName, items[1].postCount, items[1].totalLikes], ['Alice', 1, 3])
  assert.deepEqual([items[0].postCount, items[0].wikiCount, items[0].totalLikes], [1, 1, 5])
  assert.equal((await router.request('/api/v1/render/demo/contributors?limit=0')).status, 200)
  assert.equal((await (await router.request('/api/v1/render/demo/contributors?limit=0')).json() as any).items.length, 1)
  assert.equal((await router.request('/api/v1/render/missing/contributors')).status, 404)
})
