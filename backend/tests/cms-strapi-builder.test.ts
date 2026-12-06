import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { buildFieldValidator } from '../src/cms/registry/field-validators.js'
import { FIELD_TYPES } from '../src/cms/registry/registry.types.js'
import type { FieldDef } from '../src/cms/registry/registry.types.js'
import { createApp } from '../src/app.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryEntityGroupStore } from '../src/cms/admin/entity-group-store.js'
import { createSchemaLoader } from '../src/cms/admin/schema-loader.js'
import { createSchemaRegistry } from '../src/cms/registry/schema-registry.js'
import { createSchemaService } from '../src/cms/admin/schema-service.js'
import { randomUUID } from 'node:crypto'
import { createMemoryComponentStore } from './helpers/memory-component-store.js'

describe('content-type builder parity', () => {
  it('exposes extended field types and validates enumValues', () => {
    for (const type of ['decimal', 'biginteger', 'time', 'password', 'color']) assert.ok(FIELD_TYPES.includes(type as never))
    const field = { fieldType: 'enum', validationRules: { enumValues: ['draft', 'published'] }, required: true } as FieldDef
    const schema = buildFieldValidator(field)
    assert.equal(schema.safeParse('draft').success, true)
    assert.equal(schema.safeParse('other').success, false)
  })
  it('serves entity group CRUD routes', async () => {
    const stores = createMemoryStores(), groups = createMemoryEntityGroupStore()
    await stores.sites.create({ slug: 'group-site', name: 'Group site' })
    const app = createApp({ adminSites: { sites: stores.sites }, entityGroups: { sites: stores.sites, groups } })
    const base = '/api/v1/admin/sites/group-site/entity-groups'
    const created = await app.request(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Articles' }) })
    assert.equal(created.status, 201)
    const item = (await created.json()) as { id: string }
    assert.equal((await app.request(base)).status, 200)
    assert.equal((await app.request(`${base}/${item.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ name: 'Posts' }) })).status, 200)
    assert.equal((await app.request(`${base}/${item.id}`, { method: 'DELETE' })).status, 200)
  })
  it('persists entity layouts and private/configurable field settings in memory', async () => {
    const stores = createMemoryStores(), site = await stores.sites.create({ slug: 'layout-site', name: 'Layout' }), registry = createSchemaRegistry({ load: createSchemaLoader(stores.sites, stores.entities) })
    const schema = createSchemaService({ entities: stores.entities, fields: stores.fields, registry }), groupId = randomUUID()
    const entity = await schema.createEntity(site.id, { uid: 'entry', displayName: 'Entry', singularName: 'Entry', pluralName: 'Entries', groupId, mainField: 'title', listConfig: { fields: ['title'] }, editConfig: { layouts: [] } }, [{ name: 'title', label: 'Title', fieldType: 'string', private: true, configurable: false }])
    assert.equal(entity.groupId, groupId)
    assert.equal(entity.fields[0].private, true)
    const patched = await schema.updateField(site.id, 'entry', 'title', { private: false, configurable: true })
    assert.equal(patched.private, false)
    const app = createApp({ adminSchema: { sites: stores.sites, service: schema, isSlugTaken: async (_site, _uid, slug) => slug === 'hello-world' } })
    const layout = await app.request('/api/v1/admin/sites/layout-site/entity-types/entry/layouts', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ groupId, mainField: 'title', listConfig: { fields: ['title'] } }) })
    assert.equal(layout.status, 200)
    const slug = await app.request('/api/v1/admin/sites/layout-site/entity-types/entry/generate-slug', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ value: 'Hello World' }) })
    assert.equal((await slug.json() as { slug: string }).slug, 'hello-world-2')
  })
  it('creates and patches categorized components through admin routes', async () => {
    const sites = createMemoryStores().sites, site = await sites.create({ slug: 'component-site', name: 'Components' })
    const app = createApp({ adminComponents: { sites, components: createMemoryComponentStore() } }), base = `/api/v1/admin/sites/${site.slug}/components`
    const res = await app.request(base, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ uid: 'hero', displayName: 'Hero', category: 'layout', icon: 'star', fields: [] }) })
    assert.equal(res.status, 201)
    const patched = await app.request(`${base}/hero`, { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ category: 'marketing', icon: 'image' }) })
    const component = await patched.json() as { category: string; icon: string }
    assert.equal(component.category, 'marketing')
    assert.equal(component.icon, 'image')
  })
})
