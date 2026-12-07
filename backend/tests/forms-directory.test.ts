import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { registerFormsPublicRoutes } from '../src/cms/plugins/builtin/forms/forms-public-routes.js'
import { registerCmsFormsDirectoryRoutes } from '../src/routes/cms-forms-directory.js'

test('public forms directory exposes published safe summaries only', async () => {
  const store = createMemoryFormStore(), site = { id: 's1', slug: 'demo', name: 'Demo' }
  await store.upsertForm({ siteId: 's1', uid: 'contact', name: 'Contact', entityUid: 'message', fields: [{ name: 'email', label: 'Email', type: 'email' }], steps: [{ id: 'one' }], contentMapping: { secret: true } })
  await store.upsertForm({ siteId: 's1', uid: 'draft', name: 'Draft', status: 'draft', contentMapping: { private: true } })
  const router = new Hono()
  registerFormsPublicRoutes(router, { sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null } as any, store })
  router.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/forms'), body = await response.json() as any
  assert.deepEqual(body.items, [{ uid: 'contact', name: 'Contact', description: '', entityUid: 'message', fieldCount: 1, stepsCount: 1 }])
  assert.equal('contentMapping' in body.items[0], false)
  assert.equal((await router.request('/api/v1/render/missing/forms')).status, 404)
})

test('public form stats expose only published submission count', async () => {
  const store = createMemoryFormStore(), site = { id: 's1', slug: 'demo', name: 'Demo' }
  const form = await store.upsertForm({ siteId: 's1', uid: 'contact', name: 'Contact', moderationEnabled: true })
  await store.createSubmission({ siteId: 's1', formId: form.id, data: { email: 'person@example.test' }, moderationStatus: 'published' })
  await store.createSubmission({ siteId: 's1', formId: form.id, data: { email: 'private@example.test' }, moderationStatus: 'pending' })
  await store.upsertForm({ siteId: 's1', uid: 'draft', name: 'Draft', status: 'draft' })
  const router = new Hono()
  registerCmsFormsDirectoryRoutes(router, { sites: { findBySlug: async (slug: string) => slug === 'demo' ? site : null } as any, store })
  router.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/forms/contact/stats'), body = await response.json() as any
  assert.equal(response.status, 200)
  assert.deepEqual(body, { siteSlug: 'demo', uid: 'contact', name: 'Contact', publishedSubmissions: 1 })
  assert.equal(JSON.stringify(body).includes('@'), false)
  assert.equal((await router.request('/api/v1/render/demo/forms/draft/stats')).status, 404)
  assert.equal((await router.request('/api/v1/render/demo/forms/missing/stats')).status, 404)
  assert.equal((await router.request('/api/v1/render/unknown/forms/contact/stats')).status, 404)
})
