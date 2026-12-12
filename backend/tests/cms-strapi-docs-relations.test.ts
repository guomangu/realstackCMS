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
  it('applies relation connect/disconnect/set and locale wildcard queries', async () => {
    const stores = createMemoryStores(), store = createMemoryDocStore(), site = await stores.sites.create({ slug: 'relation-site', name: 'Relations' })
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) }), schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    await schema.createEntity(site.id, { uid: 'tag', displayName: 'Tag', singularName: 'Tag', pluralName: 'Tags' }, [{ name: 'name', label: 'Name', fieldType: 'string' }])
    await schema.createEntity(site.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries' }, [{ name: 'title', label: 'Title', fieldType: 'string' }])
    await schema.addField(site.id, 'entry', { name: 'tags', label: 'Tags', fieldType: 'relation', relationConfig: { targetEntityUid: 'tag', cardinality: 'manyToMany' } })
    const service = createDocumentService({ store, registry }), a = await service.documents(site.id, 'tag').create({ data: { name: 'a' } }, actor), b = await service.documents(site.id, 'tag').create({ data: { name: 'b' } }, actor)
    const entries = service.documents(site.id, 'entry'), entry = await entries.create({ data: { title: 'Post' }, relations: { tags: a.id } }, actor)
    await entries.update(entry.id, { relations: { tags: { connect: [b.id] } } }, actor)
    assert.equal((await store.relationsForDoc(entry.id)).length, 2)
    await entries.update(entry.id, { relations: { tags: { disconnect: [a.id] } } }, actor)
    assert.deepEqual((await store.relationsForDoc(entry.id)).map((r) => r.targetDocId), [b.id])
    await entries.create({ data: { title: 'English' }, locale: 'en' }, actor)
    assert.equal((await entries.findMany({ locale: '*', status: 'all' })).total, 2)
  })
})
