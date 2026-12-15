import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { registerFormsReorderRoute } from '../src/cms/plugins/builtin/forms/forms-reorder-routes.js'
import { registerCmsAppRoutes } from '../src/bootstrap-app-routes.js'

test('form reorder route preserves omitted fields and steps while ordering requested ones', async () => {
  const router = new Hono(), store = createMemoryFormStore()
  await store.upsertForm({ siteId: 'site-id', uid: 'contact', name: 'Contact', fields: [{ name: 'a', label: 'A', type: 'text' }, { name: 'b', label: 'B', type: 'text' }, { name: 'c', label: 'C', type: 'text' }], steps: [{ id: 'one' }, { id: 'two' }, { id: 'three' }] })
  registerFormsReorderRoute(router, { store, sites: {} } as any, { authorize: async () => {} } as any, async () => ({ id: 'site-id', slug: 'site', status: 'published' }))
  const response = await router.request('/api/v1/admin/sites/site/forms/contact/reorder', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: ['c', 'a'], steps: ['three'] }) })
  const form = await response.json() as any
  assert.deepEqual(form.fields.map((field: any) => field.name), ['c', 'a', 'b'])
  assert.deepEqual(form.steps.map((step: any) => step.id), ['three', 'one', 'two'])
})

test('empty plugins and core admin/public routers mount their expected endpoints', async () => {
  const app = new Hono(), store = createMemoryFormStore(), site = { id: 'site-id', slug: 'site', status: 'published' }
  await store.upsertForm({ siteId: site.id, uid: 'contact', name: 'Contact', fields: [] })
  registerCmsAppRoutes(app, {
    plugins: [], cms: { sites: { findBySlug: async () => site } }, forms: { store },
    render: {
      sites: { findBySlug: async () => site }, registry: { getSchema: async () => ({ entityTypes: [] }) },
      service: { documents: () => ({ findMany: async () => ({ items: [] }) }) },
    },
  } as never)
  assert.equal((await app.request('/api/v1/plugins')).status, 200)
  const submissions = await app.request('/api/v1/admin/sites/site/submissions')
  assert.equal(submissions.status, 200); assert.deepEqual(await submissions.json(), { total: 0, items: [] })
  assert.equal((await app.request('/api/v1/render/site/authors/alice')).status, 200)
  assert.equal((await app.request('/api/v1/admin/sites/site/forms/contact/reorder', { method: 'PATCH', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ fields: [], steps: [] }) })).status, 200)
})
