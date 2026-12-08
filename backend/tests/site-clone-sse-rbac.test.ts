import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createAdminTransferRouter } from '../src/routes/cms-admin-transfer.js'
import { createRealtimeFeedsRouter, isCommunityEvent } from '../src/routes/cms-realtime-feeds.js'
import { createEndUsersRouter } from '../src/routes/cms-end-users.js'
import { createEventBus } from '../src/cms/events/event-bus.js'
import { submitForm } from '../src/cms/plugins/builtin/forms/forms-service.js'

test('clones site data and canvas; duplicate slug conflicts', async () => {
  const stores = createMemoryStores(), source = await stores.sites.create({ slug: 'origin', name: 'Origin', themeTokens: { primary: 'blue' } }), forms = createMemoryFormStore(), canvas = createMemoryCanvasStore()
  await forms.upsertForm({ siteId: source.id, uid: 'contact', name: 'Contact', fields: [] })
  await canvas.saveRegion(source.id, null, { slug: 'header', name: 'Header', region: 'header', enabled: true, tree: [] })
  await canvas.savePattern(source.id, { uid: 'hero', name: 'Hero', tree: [] })
  const entity = { uid: 'article', fields: [] }, page = { slug: 'home', path: '/', title: 'Home', status: 'published', locale: 'en', tree: [] }
  const pages = { listBySite: async (id: string) => id === source.id ? [{ ...page, id: 'p', siteId: id }] as never : [], upsert: async () => page as never }
  const deps = { sites: stores.sites, entities: { listBySite: async (id: string) => id === source.id ? [entity] : [], findByUid: async () => null }, schemaService: { createEntity: async () => ({}) }, docs: { queryDocuments: async () => ({ items: [] }) }, media: { listBySite: async () => [] }, documentDeps: {} as never, forms, canvas, pages } as never
  const app = new Hono().route('/', createAdminTransferRouter(deps)); app.onError((e, c) => c.json({}, (e as { status?: 409 }).status ?? 500))
  const response = await app.request('/api/v1/admin/sites/origin/clone', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: 'copy', includeContent: false }) })
  assert.equal(response.status, 201)
  const result = await response.json() as { counts: Record<string, number>; site: { id: string } }
  assert.deepEqual(result.counts, { schemas: 1, documents: 0, forms: 1, pages: 1, regions: 1, patterns: 1, cards: 0, views: 0 })
  assert.equal((await forms.findFormByUid(result.site.id, 'contact'))?.name, 'Contact')
  assert.equal((await app.request('/api/v1/admin/sites/origin/clone', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ slug: 'copy' }) })).status, 409)
})

test('SSE feeds emit connected, isolate sites, and form submit publishes event', async () => {
  const events = createEventBus(), sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) }, app = new Hono().route('/', createRealtimeFeedsRouter({ sites: sites as never, events }))
  assert.match(await (await app.request('/api/v1/render/a/realtime/events?once=1')).text(), /connected/)
  assert.match(await (await app.request('/api/v1/admin/sites/a/forms/events?once=1')).text(), /connected/)
  assert.equal(isCommunityEvent('a', { type: 'document.created', siteId: 'b', occurredAt: '' }), false)
  assert.equal(isCommunityEvent('a', { type: 'document.created', siteId: 'a', occurredAt: '' }), true)
  assert.equal(isCommunityEvent('a', { type: 'schema.updated', siteId: 'a', occurredAt: '' }), false)
  const forms = createMemoryFormStore(), form = await forms.upsertForm({ siteId: 'a', uid: 'contact', name: 'Contact', fields: [] }), captured: string[] = []
  events.on('form.submitted', (event) => { captured.push(`${event.payload?.formUid}:${event.payload?.moderationStatus}`) })
  await submitForm({ store: forms, events }, { siteId: 'a', formUid: form.uid, data: {} })
  assert.deepEqual(captured, ['contact:published'])
})

test('admin role shortcut creates role and strips passwordHash from user routes', async () => {
  const roles: string[] = [], user = { id: 'u', siteId: 'a', email: 'u@example.com', username: null, roleSlug: 'authenticated', confirmed: true, blocked: false, passwordHash: 'secret' }
  const users = { listRoles: async () => [], createRole: async (_id: string, role: { slug: string }) => { roles.push(role.slug); return { ...role, id: 'r' } }, listUsers: async () => [user], createUser: async () => user, updateUser: async (_s: string, _id: string, patch: { roleSlug?: string }) => ({ ...user, ...patch }), deleteUser: async () => true }
  const app = new Hono().route('/', createEndUsersRouter({ sites: { findBySlug: async () => ({ id: 'a', slug: 'a' }) } as never, users: users as never, hasher: { hash: async () => 'hashed', verify: async () => true }, secret: 'test' }))
  const patch = await app.request('/api/v1/admin/sites/a/end-users/u/role', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ roleSlug: 'moderator' }) })
  assert.equal(patch.status, 200); assert.deepEqual(roles, ['moderator']); assert.equal('passwordHash' in await patch.json() as object, false)
  assert.equal('passwordHash' in (await (await app.request('/api/v1/admin/sites/a/end-users')).json() as { items: object[] }).items[0], false)
  const updated = await app.request('/api/v1/admin/sites/a/end-users/u', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ username: 'name' }) })
  assert.equal('passwordHash' in await updated.json() as object, false)
  const created = await app.request('/api/v1/admin/sites/a/end-users', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'new@example.com', password: 'password123' }) })
  assert.equal('passwordHash' in await created.json() as object, false)
})
