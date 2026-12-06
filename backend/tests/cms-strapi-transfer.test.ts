import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createApp } from '../src/app.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'

describe('site data transfer routes', () => {
  it('exports selected schema and content stages and supports dry-run import', async () => {
    const stores = createMemoryStores(), docs = createMemoryDocStore(), site = await stores.sites.create({ slug: 'transfer-site', name: 'Transfer' })
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) }), schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    await schema.createEntity(site.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
    const documentDeps = { store: docs, registry }
    await createDocumentService(documentDeps).documents(site.id, 'entry').create({ data: { title: 'Hello' } }, { type: 'system', id: 'test', scopes: ['*'] })
    const app = createApp({ adminSites: { sites: stores.sites }, transfer: { sites: stores.sites, entities: stores.entities, schemaService: schema, docs, media: stores.media, documentDeps } })
    const res = await app.request('/api/v1/admin/sites/transfer-site/transfer/export', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ only: ['schemas', 'content'] }) })
    assert.equal(res.status, 200)
    const bundle = await res.json() as { stages: Record<string, unknown> }
    assert.ok(bundle.stages.schemas)
    assert.ok(bundle.stages.content)
    assert.equal((await app.request('/api/v1/admin/sites/transfer-site/transfer/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ bundle, dryRun: true }) })).status, 200)
  })
})
