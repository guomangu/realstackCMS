import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'
import { assertSubmitAccess, editToken, ownsSubmission } from '../src/cms/plugins/builtin/forms/forms-moderation.js'
import { BlueprintSchema } from '../src/cms/ai/blueprint.schema.js'
const user = { type: 'user' as const, id: 'u1', scopes: ['editor'] }
test('access policy distinguishes unauthenticated and disallowed roles', () => {
  const form = { accessPolicy: { submitRole: 'roles', allowedRoles: ['admin'] } } as never
  assert.throws(() => assertSubmitAccess(form, null), /Authentification/)
  assert.throws(() => assertSubmitAccess(form, user), /interdit/)
})
test('edit own token authorizes only its matching hash; blueprint accepts forms', async () => {
  const token = editToken(), sub = { editTokenHash: token.hash } as never
  assert.equal(ownsSubmission(sub, null, token.token), true)
  assert.equal(ownsSubmission(sub, null, 'invalid'), false)
  assert.equal(BlueprintSchema.parse({ site: { slug: 'site', name: 'Site', locales: ['fr'] }, forms: [{ uid: 'contact', name: 'Contact' }] }).forms?.length, 1)
})
test('draft edit and moderation publish create mapped content', async () => {
  const store = createMemoryFormStore(), site = { id: 's1', slug: 'site' }
  await store.upsertForm({ siteId: site.id, uid: 'contact', name: 'Contact', fields: [], accessPolicy: { submitRole: 'public', editOwn: true }, moderationEnabled: true, entityUid: 'article', contentMapping: { enabled: true, fields: {} } })
  let created = 0, creation: { status?: string; data?: Record<string, unknown> } | undefined
  const app = new Hono()
  app.route('/', createFormsRouter({ store, sites: { findBySlug: async () => site } as never, documents: { documents: () => ({ create: async (input: typeof creation) => { created++; creation = input; return { id: `doc${created}` } }, update: async () => ({}) }) } as never }))
  const submitted = await app.request('/api/v1/forms/site/contact/submissions', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ data: {}, draft: true }) })
  const result = await submitted.json() as { id: string; editToken: string }
  assert.ok(result.editToken)
  const edited = await app.request(`/api/v1/forms/site/contact/submissions/${result.id}`, { method: 'PATCH', headers: { 'content-type': 'application/json', 'x-edit-token': result.editToken }, body: JSON.stringify({ data: {}, draft: false }) })
  assert.equal(edited.status, 200)
  const moderate = await app.request(`/api/v1/admin/sites/site/submissions/${result.id}/moderate`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ status: 'published' }) })
  assert.equal(moderate.status, 200)
  const moderated = await moderate.json() as { moderationStatus: string; targetDocumentId: string }
  assert.deepEqual(moderated, { ok: true, id: result.id, status: 'received', moderationStatus: 'published', computed: {}, targetDocumentId: 'doc1' })
  assert.equal(created, 1)
  assert.equal(creation?.status, 'published')
})
