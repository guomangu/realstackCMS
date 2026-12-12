import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createDocumentService } from '../src/cms/documents/document-service.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryDocStore } from './helpers/memory-doc-store.js'
import type { ActorContext } from '../src/cms/documents/document.types.js'
import { createApp } from '../src/app.js'
import { useDocumentMiddleware } from '../src/cms/documents/document-middlewares.js'

const actor: ActorContext = { type: 'user', id: 'tester', scopes: ['*'] }
describe('Strapi document behaviors', () => {
  it('projects fields, enforces unique fields, and retains first publish time through unpublish', async () => {
    const stores = createMemoryStores()
    const site = await stores.sites.create({ slug: 'strapi-docs', name: 'Docs' })
    const registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
    const schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry })
    await schema.createEntity(site.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries' }, [
      { name: 'key', label: 'Key', fieldType: 'string', uniqueValue: true }, { name: 'secret', label: 'Secret', fieldType: 'string', private: true },
    ])
    const entity = (await registry.entity(site.id, 'entry'))
    entity.fields.find((field) => field.name === 'secret')!.private = true
    const publicRegistry = { entity: async () => entity, getSchema: async () => ({ site: (await stores.sites.findById(site.id))!, entityTypes: [entity] }) }
    const service = createDocumentService({ store: createMemoryDocStore(), registry: publicRegistry as never })
    const docs = service.documents(site.id, 'entry')
    const calls: string[] = [], remove = useDocumentMiddleware(async (ctx, next) => { calls.push(ctx.operation); return next() })
    const created = await docs.create({ data: { key: 'one', secret: 'private' } }, actor)
    remove()
    assert.deepEqual(calls, ['create'])
    await assert.rejects(() => docs.create({ data: { key: 'one' } }, actor), { code: 'UNIQUE_CONSTRAINT_VIOLATION' })
    assert.deepEqual((await docs.findOne(created.id, { status: 'all', fields: ['key'] }))?.data, { key: 'one' })
    await docs.publish(created.id, {}, actor)
    const app = createApp({ documents: { sites: stores.sites, service, registry: publicRegistry as never }, authorizer: { authorize: async () => { throw new Error('anonymous') } } })
    const publicDoc = await app.request(`/api/v1/cms/strapi-docs/entry/${created.id}`)
    assert.equal((await publicDoc.json() as { data: Record<string, unknown> }).data.secret, undefined)
    const clone = await docs.clone(created.id, actor)
    assert.equal(clone.data.key, 'one-copy')
    const published = await docs.publish(created.id, {}, actor)
    const first = published.firstPublishedAt
    await docs.update(created.id, { data: { secret: 'changed' } }, actor)
    assert.equal((await docs.discardDraft(created.id, actor)).data.secret, 'private')
    await docs.unpublish(created.id, actor)
    const republished = await docs.publish(created.id, {}, actor)
    assert.equal(republished.firstPublishedAt, first)
    const bulk = await createApp({ documents: { sites: stores.sites, service } }).request('/api/v1/cms/strapi-docs/entry/bulk/unpublish', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [created.id] }) })
    assert.equal(bulk.status, 200, JSON.stringify(await bulk.json()))

    const otherSite = await stores.sites.create({ slug: 'other-strapi-docs', name: 'Other docs' })
    await schema.createEntity(otherSite.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries' }, [
      { name: 'key', label: 'Key', fieldType: 'string' },
    ])
    const foreignDocs = service.documents(otherSite.id, 'entry')
    const foreign = await foreignDocs.create({ data: { key: 'foreign' } }, actor)
    const local = await docs.create({ data: { key: 'bulk-delete' } }, actor)
    const authorizedScopes: string[] = []
    const deleteApp = createApp({
      documents: { sites: stores.sites, service },
      authorizer: { authorize: async (_context, scope) => { authorizedScopes.push(scope); return actor } },
    })
    const request = (ids: string[]) => deleteApp.request('/api/v1/cms/strapi-docs/entry/bulk/delete', {
      method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids }),
    })
    const foreignDelete = await request([foreign.id])
    assert.equal(foreignDelete.status, 404)
    assert.ok(await foreignDocs.findOne(foreign.id, { status: 'all' }), 'foreign-site document remains untouched')
    const deleted = await request([local.id])
    assert.equal(deleted.status, 200)
    const deleteResult = await deleted.json() as { items: Array<{ id: string }>; total: number }
    assert.equal(deleteResult.total, 1)
    assert.equal(deleteResult.items[0]?.id, local.id)
    assert.equal(await docs.findOne(local.id, { status: 'all' }), null)
    assert.deepEqual(authorizedScopes, ['content:write', 'content:write'])
  })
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
