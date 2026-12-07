import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { extractWikiReferences } from '../src/routes/cms-wiki-backlinks.js'
import { createWikiBacklinksRouter } from '../src/routes/cms-wiki-backlinks.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'

test('extracts unique wiki references from wiki syntax and paths', () => {
  assert.deepEqual(extractWikiReferences('[[Alpha]] /wiki/Beta /wiki/alpha'), ['alpha', 'beta'])
})

test('wiki backlinks HTTP endpoint returns published links without private-field matches', async () => {
  const rows = [
    { id: 'target', slug: 'target', status: 'published', data: { title: 'Target' } },
    { id: 'linked', slug: 'linked', status: 'published', data: { title: 'Public source', body: 'See [[target]]', secret: 'private link' } },
    { id: 'private-only', slug: 'private-only', status: 'published', data: { title: 'Private source', body: 'No link', secret: '[[target]]' } },
    { id: 'draft', slug: 'draft', status: 'draft', data: { title: 'Draft source', body: '[[target]]' } },
  ]
  const deps = {
    sites: { findBySlug: async () => ({ id: 'site-1', slug: 'demo' }) },
    registry: { getSchema: async () => ({ entityTypes: [{ uid: 'wiki-page', mainField: 'title', pathPattern: '/wiki/:slug', fields: [{ name: 'title', fieldType: 'string' }, { name: 'body', fieldType: 'text' }, { name: 'secret', fieldType: 'text', private: true }] }] }) },
    service: { documents: () => ({ findMany: async ({ status }: { status: string }) => ({ items: rows.filter((item) => item.status === status) }) }) },
  }
  const app = new Hono().route('/', createWikiBacklinksRouter(deps as never))
  const response = await app.request('/api/v1/render/demo/wiki-backlinks/target'), result = await response.json() as { total: number; items: { id: string; title: string }[] }
  assert.equal(response.status, 200); assert.equal(result.total, 1); assert.deepEqual(result.items.map((item) => item.id), ['linked'])
  assert.equal(result.items[0]?.title, 'Public source')
})

test('form stats HTTP endpoint reports moderation counts and numeric fields', async () => {
  const store = createMemoryFormStore(), sites = { findBySlug: async () => ({ id: 'site-1', slug: 'demo' }) }
  const form = await store.upsertForm({ siteId: 'site-1', uid: 'survey', name: 'Survey', fields: [{ name: 'score', label: 'Score', type: 'number' }] })
  await store.createSubmission({ siteId: 'site-1', formId: form.id, data: { score: 2 }, moderationStatus: 'pending' })
  await store.createSubmission({ siteId: 'site-1', formId: form.id, data: { score: 4 }, moderationStatus: 'published' })
  const app = new Hono().route('/', createFormsRouter({ store, sites: sites as never }))
  const response = await app.request('/api/v1/admin/sites/demo/forms/survey/stats'), result = await response.json() as { totalSubmissions: number; byModerationStatus: Record<string, number>; numericFields: Record<string, { count: number; avg: number; min: number; max: number }> }
  assert.equal(response.status, 200); assert.equal(result.totalSubmissions, 2)
  assert.deepEqual(result.byModerationStatus, { draft: 0, pending: 1, published: 1, rejected: 0 })
  assert.deepEqual(result.numericFields.score, { count: 2, sum: 6, avg: 3, min: 2, max: 4 })
})
