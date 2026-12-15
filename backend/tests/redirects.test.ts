import assert from 'node:assert/strict'
import test from 'node:test'
import { Hono } from 'hono'
import { InMemoryRedirectStore } from '../src/cms/redirects/redirect-store.js'
import { createSsrRouter } from '../src/routes/cms-ssr.js'
import { createRedirectsRouter } from '../src/routes/cms-redirect-routes.js'
import { createSeoRouter } from '../src/routes/cms-seo.js'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { generateToken } from '../src/cms/auth/token-service.js'
import { createMemoryRedirectStore } from './helpers/memory-redirect-store.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

const json = (body: unknown) => ({
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify(body),
})

test('SEO and legacy redirect routes keep distinct contracts', async () => {
  const site = {
    id: 's', slug: 'demo', status: 'published', defaultLocale: 'fr', locales: ['fr'], localeFallback: {},
  } as any
  const sites = { findBySlug: async (slug: string) => slug === 'demo' ? site : null } as any
  const seoStore = createMemoryRedirectStore()
  const cmsStore = new InMemoryRedirectStore()
  const app = new Hono()
  app.route('/', createRedirectsRouter({ store: cmsStore, sites }))
  app.route('/', createSeoRouter({ redirects: seoStore, sites }))
  app.route('/', createSsrRouter({ sites, redirects: seoStore } as any))

  const seo = await app.request('/api/v1/admin/sites/demo/redirects', json({
    sourcePath: '/old', targetPath: '/new', statusCode: 301,
  }))
  assert.equal(seo.status, 201)
  const ssr = await app.request('/s/demo/old')
  assert.equal(ssr.status, 301)
  assert.equal(ssr.headers.get('location'), '/s/demo/new')

  const legacy = await app.request('/api/v1/admin/sites/demo/cms-redirects', json({
    sourcePath: '/legacy', targetUrl: '/legacy-target', statusCode: 302,
  }))
  assert.equal(legacy.status, 201)
  const legacyList = await app.request('/api/v1/admin/sites/demo/cms-redirects')
  assert.equal(((await legacyList.json()) as { items: unknown[] }).items.length, 1)
  const legacyResolve = await app.request('/api/v1/render/demo/resolve-redirect?path=%2Flegacy')
  assert.equal(legacyResolve.status, 302)
  assert.equal(legacyResolve.headers.get('location'), '/legacy-target')
})

test('legacy redirect bulk route stays available at cms-redirects', async () => {
  const sites = { findBySlug: async () => ({ id: 's', slug: 'demo' }) } as any
  const app = new Hono()
  app.route('/', createRedirectsRouter({ store: new InMemoryRedirectStore(), sites }))
  const response = await app.request('/api/v1/admin/sites/demo/cms-redirects/bulk', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify([{ sourcePath: '/a', targetUrl: '/b', statusCode: 302 }]),
  })
  assert.equal(response.status, 201)
})

test('site-scoped token cannot update or delete another site redirect', async () => {
  const siteA = { id: 'site-a-id', slug: 'site-a' }, siteB = { id: 'site-b-id', slug: 'site-b' }
  const sites = { findBySlug: async (slug: string) => slug === siteA.slug ? siteA : slug === siteB.slug ? siteB : null } as any
  const seoStore = createMemoryRedirectStore(), redirect = await seoStore.create(siteB.id, { sourcePath: '/old', targetPath: '/original', statusCode: 301 })
  const token = generateToken(), record = { id: 'scoped', prefix: token.prefix, hash: token.hash, actorKind: 'ai', scopes: ['site:write'], allowedSiteIds: [siteA.id], rateLimitRpm: 120, expiresAt: null }
  const authorizer = createTokenAuthorizer({ tokens: { findByPrefix: async () => record, touchLastUsed: async () => {} } as any, sites })
  const app = new Hono()
  app.route('/', createSeoRouter({ redirects: seoStore, sites, authorizer }))
  registerErrorHandlers(app)
  const headers = { authorization: `Bearer ${token.plaintext}`, 'content-type': 'application/json' }
  const patch = await app.request(`/api/v1/admin/sites/site-a/redirects/${redirect.id}`, { method: 'PATCH', headers, body: JSON.stringify({ targetPath: '/changed' }) })
  assert.equal(patch.status, 404)
  assert.equal(((await patch.json()) as { error: { code: string } }).error.code, 'REDIRECT_NOT_FOUND')
  assert.equal((await seoStore.listBySite(siteB.id))[0]?.targetPath, '/original')
  const deletion = await app.request(`/api/v1/admin/sites/site-a/redirects/${redirect.id}`, { method: 'DELETE', headers })
  assert.equal(deletion.status, 404)
  assert.equal(((await deletion.json()) as { error: { code: string } }).error.code, 'REDIRECT_NOT_FOUND')
  assert.equal((await seoStore.listBySite(siteB.id)).some((row) => row.id === redirect.id), true)
})
