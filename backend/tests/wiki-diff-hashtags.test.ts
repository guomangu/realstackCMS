import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { extractHashtags } from '../src/cms/events/tag-extractor.js'
import { createWikiHistoryRouter } from '../src/routes/cms-wiki-history.js'
import { createCmsRenderSearchRouter } from '../src/routes/cms-render-search.js'

test('extractHashtags deduplicates lowercase nested tags with bounded parsing', () => {
  assert.deepEqual(extractHashtags({ title: '#Guide and (#HELLO)', body: ['x#skip #guide', '#world'] }), ['guide', 'hello', 'world'])
  assert.equal(extractHashtags({ body: Array(500).fill('#tag') }).length, 1)
})

test('wiki history includes safe diffs between published revisions only', async () => {
  const docs = { findOne: async () => ({ id: 'd', slug: 'guide', version: 3 }), listRevisions: async () => [
    { id: 'draft', version: 3, status: 'draft', changeSummary: 'draft', createdAt: '3', data: { title: 'Draft' } },
    { id: 'new', version: 2, status: 'published', changeSummary: 'update', createdAt: '2', data: { title: 'New', email: 'private@example.test', password: 'secret', nested: { secret: 'token' } } },
    { id: 'old', version: 1, status: 'published', changeSummary: 'create', createdAt: '1', data: { title: 'Old', email: 'hidden@example.test' } },
  ] }
  const app = new Hono().route('/', createWikiHistoryRouter({ sites: { findBySlug: async () => ({ id: 's', slug: 'site' }) } as never, service: { documents: () => docs } }))
  const response = await app.request('/api/v1/render/site/wiki-history/guide?includeDiff=1'), text = await response.text(), result = JSON.parse(text) as { revisions: { id: string; diff: { changedFields: string[]; preview: Record<string, { before?: string; after?: string }> } }[] }
  assert.deepEqual(result.revisions.map((revision) => revision.id), ['new', 'old'])
  assert.ok(result.revisions[0].diff.changedFields.includes('title'))
  assert.deepEqual(result.revisions[0].diff.changedFields.includes('email'), false)
  assert.doesNotMatch(text, /private@example|hidden@example|secret|password|draft/)
})

test('public search supports tag-only and query-plus-tag filtering', async () => {
  const entity = { uid: 'wiki-page', fields: [{ name: 'title', fieldType: 'string' }, { name: 'hashtags', fieldType: 'json' }], pathPattern: '/wiki/:slug' }
  const docs = [{ id: 'one', slug: 'guide', data: { title: 'Guide de jardinage', hashtags: ['guide'] } }, { id: 'two', slug: 'other', data: { title: 'Other guide', hashtags: ['news'] } }]
  const deps = { sites: { findBySlug: async () => ({ id: 's', slug: 'site' }) }, registry: { getSchema: async () => ({ entityTypes: [entity] }) }, service: { documents: () => ({ findMany: async () => ({ items: docs }) }) } }
  const app = new Hono().route('/', createCmsRenderSearchRouter(deps as never))
  const tagged = await (await app.request('/api/v1/render/site/search?tag=guide')).json() as { items: { hashtags: string[] }[] }
  assert.equal(tagged.items.length, 1); assert.deepEqual(tagged.items[0].hashtags, ['guide'])
  const combined = await (await app.request('/api/v1/render/site/search?q=Guide&tag=guide')).json() as { items: unknown[] }
  assert.equal(combined.items.length, 1)
})
