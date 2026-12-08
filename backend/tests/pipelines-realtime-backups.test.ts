import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { createTaskRunnerRouter } from '../src/routes/cms-task-runner-routes.js'
import { createRealtimeFeedsRouter } from '../src/routes/cms-realtime-feeds.js'
import { createAdminTransferRouter } from '../src/routes/cms-admin-transfer.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'

const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) } as never

test('task-run retry alias is site scoped and returns a retried run', async () => {
  const store = { listDefinitions: async () => [{ id: 't1' }], listRuns: async () => [{ id: 'r1', definitionId: 't1' }], retryRun: async (id: string) => ({ id, status: 'queued' }) }
  const app = new Hono(); app.route('/', createTaskRunnerRouter({ store: store as never, sites })); registerErrorHandlers(app)
  const response = await app.request('/api/v1/admin/sites/sitegu/task-runner/runs/r1/retry', { method: 'POST' })
  assert.equal(response.status, 200); assert.deepEqual(await response.json(), { id: 'r1', status: 'queued' })
})

test('realtime SSE connects with requested entity filter', async () => {
  const events = { on: () => () => {} }, app = new Hono()
  app.route('/', createRealtimeFeedsRouter({ sites, events: events as never })); registerErrorHandlers(app)
  const response = await app.request('/api/v1/render/sitegu/realtime?entityUid=article&once=1')
  assert.equal(response.status, 200); assert.match(await response.text(), /"entityUid":"article"/)
})

test('backup endpoints create and list exported site snapshots', async () => {
  const stores = createMemoryStores(), docs = createMemoryDocStore(), site = await stores.sites.create({ slug: 'sitegu', name: 'Site' })
  const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) }), schemaService = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
  const documentDeps = { store: docs, registry }, transfer = { sites: stores.sites, entities: stores.entities, schemaService, docs, media: stores.media, documentDeps }
  const rows: any[] = [], snapshots = { create: async (input: any) => { const row = { ...input, id: 'snapshot-1', createdAt: new Date() }; rows.push(row); return row }, findById: async (id: string) => rows.find((row) => row.id === id) ?? null, listBySite: async (siteId: string) => rows.filter((row) => row.siteId === siteId) }
  const app = new Hono(); app.route('/', createAdminTransferRouter({ ...transfer, snapshots } as never)); registerErrorHandlers(app)
  const response = await app.request(`/api/v1/admin/sites/${site.slug}/backups`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ only: ['schemas', 'content'] }) })
  assert.equal(response.status, 201)
  const backups = ((await (await app.request(`/api/v1/admin/sites/${site.slug}/backups`)).json()) as { items: { id: string }[] }).items
  assert.equal(backups.length, 1)
  assert.equal((await app.request(`/api/v1/admin/sites/${site.slug}/backups/${backups[0].id}/restore`, { method: 'POST' })).status, 200)
})
