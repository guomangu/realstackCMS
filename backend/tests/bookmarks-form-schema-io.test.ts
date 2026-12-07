import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryBookmarkStore } from '../src/cms/events/bookmark-store.js'
import { createCmsBookmarksRouter } from '../src/routes/cms-bookmarks.js'
import { signEndUserJwt } from '../src/cms/auth/end-user-jwt.js'
import { createMemoryFormStore } from '../src/cms/plugins/builtin/forms/forms-store.js'
import { createFormsRouter } from '../src/cms/plugins/builtin/forms/forms-routes.js'

test('bookmark routes require visitor JWT and isolate site/user saves and deletes', async () => {
  const store = createMemoryBookmarkStore(), secret = 'test-secret', sites = { findBySlug: async (slug: string) => ({ id: `site-${slug}`, slug }) }
  const app = new Hono().route('/', createCmsBookmarksRouter({ sites: sites as never, store, endUserSecret: secret })); app.onError((e, c) => c.json({}, (e as { status?: 401 }).status ?? 500))
  const token = (siteId: string, sub: string) => signEndUserJwt({ siteId, sub, exp: Date.now() + 10000 }, secret), auth = (value: string) => ({ authorization: `Bearer ${value}`, 'content-type': 'application/json' })
  assert.equal((await app.request('/api/v1/public/a/bookmarks')).status, 401)
  const saved = await app.request('/api/v1/public/a/bookmarks', { method: 'POST', headers: auth(token('site-a', 'u1')), body: JSON.stringify({ entityUid: 'article', documentId: 'd1', title: 'Guide' }) })
  assert.equal(saved.status, 201)
  assert.equal(((await (await app.request('/api/v1/public/a/bookmarks', { headers: auth(token('site-a', 'u1')) })).json()) as { items: unknown[] }).items.length, 1)
  assert.equal(((await (await app.request('/api/v1/public/a/bookmarks', { headers: auth(token('site-a', 'u2')) })).json()) as { items: unknown[] }).items.length, 0)
  assert.equal(((await (await app.request('/api/v1/public/b/bookmarks', { headers: auth(token('site-b', 'u1')) })).json()) as { items: unknown[] }).items.length, 0)
  assert.deepEqual(await (await app.request('/api/v1/public/a/bookmarks/article/d1', { method: 'DELETE', headers: auth(token('site-a', 'u1')) })).json(), { deleted: true })
})

test('form schema export and wrapped import round-trip without identifiers', async () => {
  const store = createMemoryFormStore(), sites = { findBySlug: async (slug: string) => ({ id: `site-${slug}`, slug }) }
  const form = await store.upsertForm({ siteId: 'site-a', uid: 'contact', name: 'Contact', fields: [{ name: 'email', label: 'Email', type: 'email' }] })
  const app = new Hono().route('/', createFormsRouter({ store, sites: sites as never }))
  const exported = await app.request('/api/v1/admin/sites/a/forms/contact/export'), bundle = await exported.json() as { version: number; form: Record<string, unknown> }
  assert.equal(bundle.version, 1); assert.equal('id' in bundle.form, false); assert.equal('siteId' in bundle.form, false)
  const imported = await app.request('/api/v1/admin/sites/b/forms/import', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(bundle) })
  const result = await imported.json() as { imported: boolean; form: { siteId: string; uid: string; id: string } }
  assert.equal(imported.status, 201); assert.equal(result.imported, true); assert.equal(result.form.siteId, 'site-b'); assert.equal(result.form.uid, 'contact'); assert.notEqual(result.form.id, form.id)
})
