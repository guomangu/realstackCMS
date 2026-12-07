import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'
import { evaluateCanvasTree } from '../src/cms/canvas/canvas-evaluator.js'

test('CSV and JSON submission exports filter moderation status and neutralize formulas', async () => {
  const store = createMemoryFormStore(), site = { id: 's', slug: 'site' }
  const form = await store.upsertForm({ siteId: 's', uid: 'contact', name: 'Contact', fields: [{ name: 'message', label: 'Message', type: 'text' }] })
  await store.createSubmission({ siteId: 's', formId: form.id, data: { message: '=SUM(1,2)' }, moderationStatus: 'pending' })
  await store.createSubmission({ siteId: 's', formId: form.id, data: { message: 'ok' }, moderationStatus: 'published' })
  const app = new Hono().route('/', createFormsRouter({ store, sites: { findBySlug: async () => site } as never }))
  const csv = await app.request('/api/v1/admin/sites/site/forms/contact/submissions/export?moderationStatus=pending')
  assert.equal(csv.status, 200)
  assert.match(await csv.text(), /'\=SUM\(1,2\)/)
  const json = await app.request('/api/v1/admin/sites/site/forms/contact/submissions/export?format=json&moderationStatus=pending')
  const result = await json.json() as { count: number; items: unknown[] }
  assert.equal(result.count, 1)
  assert.equal(result.items.length, 1)
})

test('/posts/:slug detail bindings resolve reaction docId and comment form embed', async () => {
  const tree = [
    { type: 'ui.reaction_bar', props: { docId: { source: 'route_entity', path: 'id' }, likes: { source: 'route_entity', path: 'likes' } } },
    { type: 'ui.form_embed', props: { formUid: { source: 'static', value: 'ajouter-commentaire' } } },
  ]
  const resolved = await evaluateCanvasTree(tree, { routeEntity: { id: 'doc-1', likes: 3 } })
  assert.equal(resolved[0].props.docId, 'doc-1')
  assert.equal(resolved[1].props.formUid, 'ajouter-commentaire')
})
