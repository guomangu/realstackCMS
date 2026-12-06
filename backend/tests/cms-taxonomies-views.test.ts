import test from 'node:test'
import assert from 'node:assert/strict'
import { createMemoryTaxonomyStore } from '../src/cms/canvas/taxonomy-store.js'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { executeView } from '../src/cms/views/view-executor.js'
test('taxonomy store creates hierarchy and soft-deletes terms', async () => {
  const store = createMemoryTaxonomyStore(), tax = await store.create('s', { uid: 'tags', name: 'Tags' })
  const parent = await store.addTerm('s', tax.id, { slug: 'news', name: 'News' })
  const child = await store.addTerm('s', tax.id, { slug: 'local', name: 'Local', parentId: parent.id })
  assert.equal(child.parentId, parent.id)
  assert.equal(await store.removeTerm('s', child.id), true)
  assert.equal((await store.list('s')).length, 1)
})
test('taxonomy HTTP routes support nested term CRUD', async () => {
  const stores = createMemoryStores(), taxonomies = createMemoryTaxonomyStore(); await stores.sites.create({ slug: 'tax-site', name: 'Tax' })
  const app = createApp({ taxonomies: { sites: stores.sites, store: taxonomies } }), base = '/api/v1/admin/sites/tax-site/taxonomies'
  const created = await app.request(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: 'topics', name: 'Topics' }) }), tax = await created.json() as { id: string }
  assert.equal(created.status, 201)
  const term = await app.request(`${base}/${tax.id}/terms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: 'news', name: 'News' }) }), row = await term.json() as { id: string }
  assert.equal(term.status, 201); assert.equal((await app.request(base)).status, 200)
  const listedTerms = await app.request(`${base}/${tax.id}/terms`), termsBody = await listedTerms.json() as { items: { id: string }[] }
  assert.equal(listedTerms.status, 200); assert.equal(termsBody.items.length, 1)
  assert.equal((await app.request(`${base}/${tax.id}/terms/${row.id}`, { method: 'DELETE' })).status, 200)
  assert.equal((await app.request(`${base}/${tax.id}`, { method: 'DELETE' })).status, 200)
})
test('view execution combines OR filters and contextual route/document filters', async () => {
  let captured: Record<string, unknown> = {}
  const api = { findMany: async (q: Record<string, unknown>) => { captured = q; return { items: [], total: 0, limit: 3, offset: 0 } } } as never
  const view = { uid: 'cards', siteId: 's', id: 'v', name: 'Cards', entityUid: 'article', queryConfig: { filters: { state: 'published' } }, exposedFilters: [{ field: 'category' }], displayMode: 'grid', cardTemplateUid: '', layoutConfig: {}, cacheTtlSec: 0, filterLogic: 'OR', contextualFilters: [{ excludeCurrentDocId: true }, { matchRouteField: 'data.category', field: 'category' }] } as never
  await executeView(view, { filters: { category: 'news' }, limit: 3, currentDocId: 'd1', routeEntity: { data: { category: 'news' } } }, api)
  const filters = captured.filters as Record<string, unknown>
  assert.ok(Array.isArray(filters.$or)); assert.equal(filters.documentId && (filters.documentId as Record<string, unknown>).$ne, 'd1')
  captured = {}; await executeView({ ...view, filterLogic: 'AND' } as never, { filters: { category: 'news' } }, api)
  assert.ok(Array.isArray((captured.filters as Record<string, unknown>).$and))
})
