import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { createAdminSitesRouter } from '../src/routes/cms-admin-sites.js'
import { createTokenAuthorizer } from '../src/cms/auth/rbac-middleware.js'
import { generateToken } from '../src/cms/auth/token-service.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { createMemoryAiStores } from './helpers/memory-ai-stores.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

test('site-limited tokens see only allowed sites and cannot create global sites', async () => {
  const stores = createMemoryStores(), ai = createMemoryAiStores()
  const initial = generateToken()
  await ai.tokens.create({ name: 'provisioner', scopes: ['site:read', 'site:write'] }, initial.prefix, initial.hash)
  const authorizer = createTokenAuthorizer({ tokens: ai.tokens, sites: stores.sites })
  const app = new Hono()
  app.route('/', createAdminSitesRouter({ sites: stores.sites, authorizer }))
  registerErrorHandlers(app)
  const initialHeaders = { authorization: `Bearer ${initial.plaintext}`, 'content-type': 'application/json' }
  const createdResponse = await app.request('/api/v1/admin/sites', { method: 'POST', headers: initialHeaders, body: JSON.stringify({ slug: 'first-site', name: 'First site' }) })
  assert.equal(createdResponse.status, 201)
  const created = await createdResponse.json() as { id: string }
  await stores.sites.create({ slug: 'other-site', name: 'Other site' })

  const limited = generateToken()
  await ai.tokens.create({ name: 'site-agent', scopes: ['site:read', 'site:write'], allowedSiteIds: [created.id] }, limited.prefix, limited.hash)
  const headers = { authorization: `Bearer ${limited.plaintext}`, 'content-type': 'application/json' }
  const list = await app.request('/api/v1/admin/sites', { headers })
  assert.equal(list.status, 200)
  assert.deepEqual((await list.json() as { items: { id: string }[] }).items.map((site) => site.id), [created.id])
  const refused = await app.request('/api/v1/admin/sites', { method: 'POST', headers, body: JSON.stringify({ slug: 'unauthorized-site', name: 'Unauthorized site' }) })
  assert.equal(refused.status, 403)
  assert.equal(((await refused.json()) as { error: { code: string } }).error.code, 'SITE_NOT_ALLOWED')
  assert.equal(await stores.sites.findBySlug('unauthorized-site'), null)
})
