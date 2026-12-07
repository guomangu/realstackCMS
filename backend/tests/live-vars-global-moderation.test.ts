import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerGlobalSubmissionsRoute } from '../src/cms/plugins/builtin/forms/forms-global-submissions.js'
import { interpolateSiteVars } from '../src/cms/pages/site-theme.js'

test('global moderation submissions are enriched, sorted, and site scoped', async () => {
  const router = new Hono(), records = [
    { id: 'old', siteId: 's1', formId: 'f1', moderationStatus: 'pending', createdAt: '2024-01-01', data: {} },
    { id: 'new', siteId: 's1', formId: 'f2', moderationStatus: 'pending', createdAt: '2024-02-01', data: {} },
    { id: 'leak', siteId: 's2', formId: 'f2', moderationStatus: 'pending', createdAt: '2024-03-01', data: {} },
  ]
  const deps: any = { sites: {}, store: { listForms: async (id: string) => id === 's1' ? [{ id: 'f1', uid: 'one', name: 'One' }, { id: 'f2', uid: 'two', name: 'Two' }] : [], listSubmissions: async (id: string) => records.filter((x) => x.siteId === id) } }
  registerGlobalSubmissionsRoute(router, deps, { authorize: async () => {} } as any, async () => ({ id: 's1', slug: 'site' }))
  const response = await router.request('/api/v1/admin/sites/site/submissions?moderationStatus=pending')
  const body = await response.json() as any
  assert.deepEqual(body.items.map((x: any) => x.id), ['new', 'old'])
  assert.deepEqual(body.items.map((x: any) => x.formUid), ['two', 'one'])
})

test('nested custom variables interpolate for rendered content', () => {
  assert.equal((interpolateSiteVars({ title: '{{var.brand.name}}' } as any, { brand: { name: 'Example' } } as any) as any).title, 'Example')
})
