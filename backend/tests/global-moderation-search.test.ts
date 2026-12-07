import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { registerGlobalSubmissionsRoute } from '../src/cms/plugins/builtin/forms/forms-global-submissions.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'

const auth: any = { authorize: async () => {} }
test('global moderation search filters and enriches only site submissions', async () => {
  const store = createMemoryFormStore(), site = { id: 's1', slug: 'demo' }
  const one = await store.upsertForm({ siteId: 's1', uid: 'contact', name: 'Contact Form' }), two = await store.upsertForm({ siteId: 's1', uid: 'feedback', name: 'Feedback Form' })
  await store.createSubmission({ siteId: 's1', formId: one.id, data: { message: 'Searchable Alpha' }, moderationStatus: 'pending' })
  await store.createSubmission({ siteId: 's1', formId: two.id, data: { message: 'Beta' }, moderationStatus: 'published' })
  await store.createSubmission({ siteId: 's2', formId: one.id, data: { message: 'Alpha leak' }, moderationStatus: 'pending' })
  const router = new Hono(), sites: any = { findBySlug: async (slug: string) => slug === 'demo' ? site : null }
  registerGlobalSubmissionsRoute(router, { store, sites } as any, auth, async (c: any) => { const found = await sites.findBySlug(c.req.param('siteSlug')); if (!found) throw Object.assign(new Error('missing'), { status: 404 }); return found })
  router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const q = await (await router.request('/api/v1/admin/sites/demo/submissions?q=alpha')).json() as any
  assert.equal(q.total, 1); assert.equal(q.items[0].formUid, 'contact'); assert.equal(q.items[0].formName, 'Contact Form')
  assert.equal((await (await router.request('/api/v1/admin/sites/demo/submissions?formUid=feedback')).json() as any).items.length, 1)
  assert.equal((await (await router.request('/api/v1/admin/sites/demo/submissions?moderationStatus=pending')).json() as any).items.length, 1)
  assert.equal((await router.request('/api/v1/admin/sites/unknown/submissions')).status, 404)
})

test('bulk moderation approves submissions across forms in one request', async () => {
  const store = createMemoryFormStore(), sites: any = { findBySlug: async () => ({ id: 'site1', slug: 'demo' }) }
  const a = await store.upsertForm({ siteId: 'site1', uid: 'one', name: 'One' }), b = await store.upsertForm({ siteId: 'site1', uid: 'two', name: 'Two' })
  const first = await store.createSubmission({ siteId: 'site1', formId: a.id, data: {}, moderationStatus: 'pending' })
  const second = await store.createSubmission({ siteId: 'site1', formId: b.id, data: {}, moderationStatus: 'pending' })
  const router = createFormsRouter({ store, sites, authorizer: auth } as any)
  const response = await router.request('/api/v1/admin/sites/demo/submissions/bulk-moderate', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ ids: [first.id, second.id], status: 'published' }) })
  assert.equal(response.status, 200)
  assert.deepEqual((await store.listSubmissions('site1', undefined, 10)).map((item) => item.moderationStatus), ['published', 'published'])
})
