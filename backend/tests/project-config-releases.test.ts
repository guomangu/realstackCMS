import test from 'node:test'
import assert from 'node:assert/strict'
import { ApiError } from '../src/lib/errors.js'
import { createApp } from '../src/app.js'
import { createReleasesRouter } from '../src/routes/cms-releases.js'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { pageReleaseDeps } from '../src/bootstrap-deps-parity.js'
import { setup, snapshotOfDoc } from './cms-releases.support.js'

test('project config exposes site-scoped snapshot, diff, apply and RBAC', async () => {
  let current: Record<string, unknown> = { title: 'before' }
  const scopes: string[] = []
  const app = createApp({
    projectConfig: {
      sites: { findBySlug: async (slug) => ({ id: slug, slug }) } as never,
      config: {
        snapshot: async () => current,
        diff: async (_id, next) => ({ changed: next.title !== current.title }),
        apply: async (_id, next) => (current = next),
      },
      authorizer: { authorize: async (c, scope) => { assert.equal(c.req.header('authorization'), 'Bearer test-session'); scopes.push(scope) } } as never,
    },
  })
  const base = '/api/v1/admin/sites/site/project-config'
  const session = { headers: { authorization: 'Bearer test-session' } }
  assert.deepEqual(await (await app.request(base, session)).json(), { snapshot: { title: 'before' } })
  const body = { headers: { ...session.headers, 'content-type': 'application/json' }, body: JSON.stringify({ config: { title: 'after' } }) }
  assert.deepEqual(await (await app.request(`${base}/diff`, { method: 'POST', ...body })).json(), { diff: { changed: true } })
  assert.deepEqual(await (await app.request(`${base}/apply`, { method: 'POST', ...body })).json(), { applied: { title: 'after' } })
  assert.deepEqual(scopes, ['sites:read', 'sites:read', 'sites:write'])
  const denied = createApp({ projectConfig: { sites: { findBySlug: async () => ({ id: 'x' }) } as never, config: { snapshot: async () => ({}), diff: async () => ({}), apply: async () => ({}) }, authorizer: { authorize: async () => { throw new ApiError(403, 'FORBIDDEN', 'Forbidden') } } as never } })
  assert.equal((await denied.request(base)).status, 403)
})

test('release publish endpoint applies all release snapshots and reports success', async () => {
  const { app, site, docA, docStore, releases } = await setup()
  const release = await releases.create(site.id, { name: 'Atomic release', createdBy: 'studio' })
  const snapshot = await snapshotOfDoc(docStore, docA.id)
  await releases.addItem(release.id, { docRowId: docA.id, entityUid: 'article', snapshot })
  const response = await app.request(`/api/v1/admin/sites/demo/releases/${release.id}/publish`, { method: 'POST' })
  assert.equal(response.status, 200)
  const result = await response.json() as { release: { status: string }; published: string[] }
  assert.equal(result.release.status, 'published')
  assert.deepEqual(result.published, [docA.id])
})

test('release route snapshots pages and delegates atomic page/document publication', async () => {
  const { stores, site, docA, docStore, releases } = await setup()
  const release = await releases.create(site.id, { name: 'Page release', createdBy: 'studio' })
  await releases.addItem(release.id, { docRowId: docA.id, entityUid: 'article', snapshot: await snapshotOfDoc(docStore, docA.id) })
  let saved: unknown, pagePublished = false
  const pages = {
    snapshot: async (_site: string, id: string) => ({ id, title: 'Snapshot' }),
    addItem: async (_release: string, item: unknown) => (saved = item),
    publish: async (_release: string, docs: () => Promise<unknown>) => { const result = await docs(); pagePublished = true; return { result, pagePublished } },
  }
  const app = new Hono()
  app.route('/', createReleasesRouter({ sites: stores.sites, releases, docStore, pageReleases: pages } as never))
  registerErrorHandlers(app)
  const base = `/api/v1/admin/sites/demo/releases/${release.id}`
  assert.equal((await app.request(`${base}/items`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pageId: 'home' }) })).status, 201)
  assert.deepEqual(saved, { pageId: 'home', snapshot: { id: 'home', title: 'Snapshot' } })
  const response = await app.request(`${base}/publish`, { method: 'POST' })
  assert.equal(response.status, 200)
  assert.equal(pagePublished, true)
})

test('production page release adapter persists page snapshot items', async () => {
  const saved: unknown[] = [], page = { id: 'page-1', siteId: 'site', title: 'Home' }
  const releases = { get: async () => ({ id: 'r1', siteId: 'site' }), addItem: async (_id: string, item: unknown) => (saved.push(item), item) }
  const cms = { sites: { findBySlug: async () => ({ id: 'site' }) }, pages: { findById: async () => page, upsert: async () => page } }
  const adapter = pageReleaseDeps(cms as never, releases as never, async (run) => run())
  const app = new Hono(); app.route('/', createReleasesRouter({ sites: cms.sites, releases, docStore: {} as never, pageReleases: adapter } as never)); registerErrorHandlers(app)
  const response = await app.request('/api/v1/admin/sites/demo/releases/r1/items', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ pageId: page.id }) })
  assert.equal(response.status, 201)
  assert.deepEqual(saved, [{ docRowId: page.id, entityUid: '__page__', snapshot: page }])
})
