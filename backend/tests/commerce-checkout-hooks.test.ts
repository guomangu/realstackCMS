import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { createCommercePublicRouter } from '../src/routes/cms-commerce-public.js'
import { createCommerceAdminRouter } from '../src/routes/cms-commerce-admin.js'
import { createAdminWebhooksRouter } from '../src/routes/cms-admin-webhooks.js'
import { createAdminAuditRouter } from '../src/routes/cms-admin-audit.js'
import { createApiKeysRouter } from '../src/routes/cms-apikeys-routes.js'

const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) } as never
const json = (body: unknown) => ({ method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })

test('checkout and coupons routes return API success contracts', async () => {
  const commerce = { createOrder: async (siteId: string, cartToken: string, email: string) => ({ siteId, cartToken, email }), createCoupon: async (c: unknown) => c, listCoupons: async () => [], getCart: async () => ({ status: 'active', items: [{ productId: 'p', quantity: 1 }] }), getCoupon: async () => null, listProducts: async () => [{ id: 'p', siteId: 'sitegu', title: 'P', priceCents: 500, stock: 1, status: 'published' }], findOrderByIdempotencyKey: async () => null }
  const app = new Hono(); app.route('/', createCommercePublicRouter({ commerce: commerce as never, sites })); app.route('/', createCommerceAdminRouter({ commerce: commerce as never, sites })); registerErrorHandlers(app)
  assert.equal((await app.request('/api/v1/render/sitegu/commerce/checkout', json({ cartToken: 'cart', email: 'buyer@example.com' }))).status, 201)
  assert.deepEqual(await (await app.request('/api/v1/admin/sites/sitegu/commerce/coupons')).json(), { items: [] })
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/commerce/coupons', json({ code: 'SAVE', percentOff: 10 }))).status, 201)
})

test('edge hooks and audit replay routes honor success contracts', async () => {
  const webhooks = { listBySite: async () => [], create: async (_site: string, body: unknown) => body }
  const app = new Hono()
  app.route('/', createAdminWebhooksRouter({ sites, webhooks: webhooks as never, ipResolver: { resolve4: async () => ['93.184.216.34'] } as never }))
  app.route('/', createAdminAuditRouter({ sites, audit: {} as never, replay: async (siteId, id) => ({ siteId, id, replayed: true }) }))
  registerErrorHandlers(app)
  assert.deepEqual(await (await app.request('/api/v1/admin/sites/sitegu/edge-hooks')).json(), { items: [] })
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/edge-hooks', json({ name: 'hook', url: 'https://example.com/hook', events: ['*'], enabled: true, headers: {} }))).status, 201)
  assert.equal((await app.request('/api/v1/admin/sites/sitegu/audit-logs/a1/replay', { method: 'POST' })).status, 200)
})

test('API key scopes endpoint publishes the granular scope matrix', async () => {
  const app = new Hono(); app.route('/', createApiKeysRouter({ sites, store: {} as never })); registerErrorHandlers(app)
  const response = await app.request('/api/v1/admin/sites/sitegu/api-keys/scopes')
  assert.equal(response.status, 200)
  const scopes = (await response.json() as { items: { scope: string }[] }).items.map((item) => item.scope)
  assert.ok(scopes.includes('commerce:write') && scopes.includes('media:read'))
})
