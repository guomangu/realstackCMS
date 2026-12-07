import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createCmsTagsRouter } from '../src/routes/cms-tags.js'
import { createCmsAuthorsRouter } from '../src/routes/cms-authors.js'
import { slugifyHandle } from '../src/cms/documents/public-doc-summary.js'

test('tag cloud counts each published document once, excludes drafts, clamps limits and 404s', async () => {
  const fields = ['body', 'contributors'].map((name) => ({ name, public: true }))
  const data: Record<string, any[]> = { post: [{ status: 'published', data: { body: '#alpha #beta #alpha' } }, { status: 'published', data: { body: '#alpha' } }, { status: 'draft', data: { body: '#hidden' } }], 'wiki-page': [{ status: 'published', data: { body: '#beta' } }] }
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields }, { uid: 'wiki-page', fields }, { uid: 'comment', fields }] }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: data[uid] ?? [] }) }) } }
  const router = createCmsTagsRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/tags'), items = (await response.json() as any).items
  assert.deepEqual(items, [{ tag: 'alpha', count: 2 }, { tag: 'beta', count: 2 }])
  assert.equal((await (await router.request('/api/v1/render/demo/tags?limit=0')).json() as any).items.length, 1)
  assert.equal((await router.request('/api/v1/render/missing/tags')).status, 404)
})

test('handles slugify consistently for author lookups with accents and spaces', async () => {
  assert.equal(slugifyHandle('Équipe technique'), 'equipe-technique')
  assert.equal(slugifyHandle('A'.repeat(60)).length, 40)
  const fields = [{ name: 'contributors', public: true }]
  const deps: any = { sites: { findBySlug: async () => ({ id: 's1', slug: 'demo' }) }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields }] }) }, service: { documents: () => ({ findMany: async () => ({ items: [{ id: '1', slug: 'post', status: 'published', data: { contributors: 'Équipe technique' } }] }) }) } }
  const router = createCmsAuthorsRouter(deps)
  assert.equal((await router.request('/api/v1/render/demo/authors/equipe-technique')).status, 200)
  assert.equal((await (await router.request('/api/v1/render/demo/authors/equipe-technique')).json() as any).totalDocuments, 1)
})
