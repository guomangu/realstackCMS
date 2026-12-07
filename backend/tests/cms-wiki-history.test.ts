import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createWikiHistoryRouter } from '../src/routes/cms-wiki-history.js'
import { validateCanvasTree } from '../src/cms/canvas/canvas-validator.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'
import { recipeDetailTree } from '../src/cms/canvas/recipes.js'

test('public wiki history hides unpublished documents and redacts revision actors', async () => {
  const rows = [{ id: 'r3', version: 3, status: 'draft', changeSummary: 'private draft', createdAt: '2024-03-01' }, { id: 'r2', version: 2, status: 'published', changeSummary: 'update', createdAt: '2024-02-01', actorId: 'secret', email: 'private' }, { id: 'r1', version: 1, status: 'published', changeSummary: 'create', createdAt: '2024-01-01', actorType: 'user' }]
  const docs = { findOne: async (slug: string) => slug === 'draft' || slug === 'missing' ? null : { id: 'd', slug, version: 2 }, listRevisions: async () => rows }
  const app = new Hono().route('/', createWikiHistoryRouter({ sites: { findBySlug: async (slug) => slug === 'site' ? { id: 's', slug: 'site' } as never : null }, service: { documents: () => docs } }))
  app.onError((error, c) => c.json({ error: error.message }, (error as { status?: 404 }).status ?? 500))
  assert.equal((await app.request('/api/v1/render/site/wiki-history/draft')).status, 404)
  assert.equal((await app.request('/api/v1/render/site/wiki-history/missing')).status, 404)
  assert.equal((await app.request('/api/v1/render/unknown/wiki-history/article')).status, 404)
  const response = await app.request('/api/v1/render/site/wiki-history/article')
  const result = await response.json() as { currentVersion: number; revisions: Record<string, unknown>[] }
  assert.equal(result.currentVersion, 2)
  assert.deepEqual(result.revisions.map((r) => r.version), [2, 1])
  assert.deepEqual(Object.keys(result.revisions[0]).sort(), ['createdAt', 'id', 'status', 'summary', 'version'])
})

test('wiki history builtin validates, escapes SSR values, and appears in wiki recipe', () => {
  const node = { id: 'wiki-history', type: 'ui.wiki_history', props: { entityUid: 'wiki-page', slug: '<page>', title: 'History & edits' } }
  assert.deepEqual(validateCanvasTree([node]), [])
  const html = renderCanvasNodes([node] as never)
  assert.match(html, /data-wiki-history="&lt;page&gt;"/)
  assert.match(html, /History &amp; edits/)
  const wiki = recipeDetailTree('wiki-page', 'proposer-edition')
  assert.ok(wiki.some((item) => item.id === 'wiki-history' && item.props.slug.path === 'slug'))
})
