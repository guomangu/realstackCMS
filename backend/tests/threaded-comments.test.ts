import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsCommentsThreadRouter } from '../src/routes/cms-comments-thread.js'

test('comments are filtered into a cycle-safe tree capped at three levels', async () => {
  const fields = ['postSlug', 'post-slug', 'author', 'body'].map((name) => ({ name, public: true }))
  const records = [
    { id: 'a', status: 'published', data: { postSlug: 'one', author: 'Équipe technique', body: 'root' } },
    { id: 'b', status: 'published', data: { postSlug: 'one', parentId: 'a', body: 'reply' } },
    { id: 'c', status: 'published', data: { postSlug: 'one', parentId: 'b', body: 'third' } },
    { id: 'd', status: 'published', data: { postSlug: 'one', parentId: 'c', body: 'deep' } },
    { id: 'e', status: 'published', data: { postSlug: 'other', body: 'other post' } },
    { id: 'f', status: 'published', data: { 'post-slug': 'one', body: 'macro seed' } },
    { id: 'draft', status: 'draft', data: { postSlug: 'one', body: 'secret' } },
    { id: 'x', status: 'published', data: { postSlug: 'one', parentId: 'y', body: 'cycle' } },
    { id: 'y', status: 'published', data: { postSlug: 'one', parentId: 'x', body: 'cycle' } },
  ]
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'comment', fields }] }) }, service: { documents: () => ({ findMany: async () => ({ items: records }) }) } }
  const router = createCmsCommentsThreadRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/comments?postSlug=one'), roots = (await response.json() as any).items
  const root = roots.find((item: any) => item.id === 'a')
  assert.equal(root.replies[0].id, 'b'); assert.deepEqual(root.replies[0].replies.map((item: any) => item.id), ['c', 'd'])
  assert.equal(root.handle, 'equipe-technique')
  assert.equal(roots.find((item: any) => item.id === 'f')?.postSlug, 'one')
  assert.equal(roots.some((item: any) => item.id === 'e' || item.id === 'draft'), false)
  const depth = (items: any[], level = 1): number => Math.max(level, ...items.flatMap((item) => item.replies.length ? [depth(item.replies, level + 1)] : [level]))
  assert.equal(depth(roots), 3)
})

test('unknown site returns 404', async () => {
  const router = createCmsCommentsThreadRouter({ sites: { findBySlug: async () => null } } as any)
  router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  assert.equal((await router.request('/api/v1/render/missing/comments')).status, 404)
})
