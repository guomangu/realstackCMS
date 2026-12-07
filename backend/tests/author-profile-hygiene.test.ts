import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { extractSocialTokens } from '../src/cms/events/social-tokens.js'
import { extractHashtags } from '../src/cms/events/tag-extractor.js'
import { extractMentions } from '../src/cms/events/notification-store.js'
import { createCmsAuthorsRouter } from '../src/routes/cms-authors.js'

test('social token extractor preserves hashtag and mention parity with traversal guards', () => {
  const tree = { a: '#Guide', nested: ['(@Alice)', '#GUIDE @Bob'] }
  assert.deepEqual(extractHashtags(tree), ['guide'])
  assert.deepEqual(extractMentions(tree), ['alice', 'bob'])
  let deep: unknown = '#Hidden'; for (let i = 0; i < 10; i++) deep = { next: deep }
  assert.deepEqual(extractSocialTokens(deep, /(?:^|\s)#([a-z0-9_-]{2,32})/g), [])
  const many = Array.from({ length: 30 }, (_, i) => `#tag${String(i).padStart(2, '0')}`).join(' ')
  assert.equal(extractSocialTokens({ value: `${many} ${'a'.repeat(100_000)}` }, /(?:^|\s)#([a-z0-9_-]{2,32})/g).length, 20)
})

test('author profiles include published, redacted author matches and aggregate likes', async () => {
  const entities = [{ uid: 'post', mainField: 'title', pathPattern: '/posts/:slug', fields: [{ name: 'title', fieldType: 'string' }, { name: 'author', fieldType: 'string' }, { name: 'body', fieldType: 'text' }, { name: 'likes', fieldType: 'number' }, { name: 'email', fieldType: 'string', private: true }, { name: 'password', fieldType: 'password' }] }, { uid: 'wiki-page', mainField: 'title', pathPattern: '/wiki/:slug', fields: [{ name: 'title', fieldType: 'string' }, { name: 'contributors', fieldType: 'json' }, { name: 'likes', fieldType: 'number' }] }]
  const rows = { post: [{ id: 'p1', slug: 'hello', createdAt: '2024-01-01', data: { title: 'Hello', author: 'Alice', body: 'Public', likes: 5, email: 'secret@example.test', password: 'secret' } }, { id: 'draft', slug: 'hidden', status: 'draft', data: { title: 'Draft', author: 'alice', likes: 99 } }], 'wiki-page': [{ id: 'w1', slug: 'guide', data: { title: 'Guide', contributors: ['Alice', 'Bob'], likes: 7 } }] }
  const deps = { sites: { findBySlug: async () => ({ id: 's', slug: 'site' }) }, registry: { getSchema: async () => ({ entityTypes: entities }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async (query: { status: string }) => ({ items: query.status === 'published' ? rows[uid as keyof typeof rows].filter((row) => row.status !== 'draft') : [] }) }) } }
  const app = new Hono().route('/', createCmsAuthorsRouter(deps as never)); app.onError((e, c) => c.json({}, (e as { status?: 400 }).status ?? 500))
  const response = await app.request('/api/v1/render/site/authors/ALICE'), text = await response.text(), result = JSON.parse(text) as { totalDocuments: number; totalLikes: number; items: { entityUid: string }[] }
  assert.equal(result.totalDocuments, 2); assert.equal(result.totalLikes, 12); assert.deepEqual(result.items.map((item) => item.entityUid), ['post', 'wiki-page'])
  assert.doesNotMatch(text, /secret@example|password|Draft/)
  assert.equal((await app.request('/api/v1/render/site/authors/a')).status, 400)
  assert.equal((await app.request('/api/v1/render/site/authors/%20alice%20')).status, 400)
})
