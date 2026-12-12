import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import type { ActorContext } from '../src/cms/documents/document.types.js'

const actor: ActorContext = { type: 'user', id: 'tester', scopes: ['*'] }
describe('Strapi document behaviors', () => {
  it('writes a new revision when deleting a published document', async () => {
    const stores = createMemoryStores(), store = createMemoryDocStore()
    const site = await stores.sites.create({ slug: 'delete-revisions', name: 'Delete revisions' })
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
    const schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    await schema.createEntity(site.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries' }, [
      { name: 'title', label: 'Title', fieldType: 'string' },
    ])
    const docs = createDocumentService({ store, registry }).documents(site.id, 'entry')
    const created = await docs.create({ data: { title: 'Versioned entry' } }, actor)
    const published = await docs.publish(created.id, {}, actor)
    assert.equal(published.version, 2)

    const deleted = await docs.delete(created.id, actor)
    assert.equal(deleted.id, created.id)
    const revisions = await store.listRevisions(created.id, 10)
    assert.deepEqual(revisions.map((revision) => [revision.version, revision.changeSummary]).sort((a, b) => Number(a[0]) - Number(b[0])), [
      [1, 'create'], [2, 'publish'], [3, 'delete'],
    ])
    assert.equal(await docs.findOne(created.id, { status: 'all' }), null)
  })
})
