import test from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { registerErrorHandlers } from '../src/lib/errors.js'
import { LoyaltyStore } from '../src/cms/loyalty/loyalty-store.js'
import { createLoyaltyRouter } from '../src/routes/cms-loyalty-routes.js'

const sites = { findBySlug: async (slug: string) => ({ id: slug, slug }) }
function appFor(store: LoyaltyStore) {
  const app = new Hono()
  app.route('/', createLoyaltyRouter({ store, sites }))
  registerErrorHandlers(app)
  return app
}

test('loyalty points and gift cards retain their HTTP contract', async () => {
  const app = appFor(new LoyaltyStore())
  const points = await app.request('/api/v1/admin/sites/site-a/loyalty/points', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ account: 'member', points: 10, reason: 'welcome' }),
  })
  assert.equal(points.status, 201)
  const balance = await app.request('/api/v1/render/site-a/loyalty/balance?account=member')
  assert.equal((await balance.json() as { points: number }).points, 10)

  const path = '/api/v1/admin/sites/site-a/loyalty/gift-cards'
  const created = await app.request(path, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'CODE1234', balanceCents: 500 }),
  })
  assert.equal(created.status, 201)
  const createdBody = await created.json() as Record<string, unknown>
  assert.equal(createdBody.code, 'CODE1234')
  assert.equal('codeHash' in createdBody, false)
  assert.equal('code_hash' in createdBody, false)
  assert.equal((await app.request(path)).status, 200)
  const duplicate = await app.request(path, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'CODE1234', balanceCents: 500 }),
  })
  assert.equal(duplicate.status, 409)
})

test('gift-card reads and redemption are scoped to their site', async () => {
  const app = appFor(new LoyaltyStore())
  await app.request('/api/v1/admin/sites/site-a/loyalty/gift-cards', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'SITEA1234', balanceCents: 1000 }),
  })
  const crossRead = await app.request('/api/v1/render/site-b/loyalty/gift-cards/SITEA1234')
  assert.equal(crossRead.status, 404)
  const crossRedeem = await app.request('/api/v1/render/site-b/loyalty/redeem', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code: 'SITEA1234', amountCents: 400 }),
  })
  assert.equal(crossRedeem.status, 409)
  assert.equal((await (await app.request('/api/v1/render/site-a/loyalty/gift-cards/SITEA1234')).json() as { balanceCents: number }).balanceCents, 1000)
})

test('gift-card redemption supports partial and exact balance without overspending', async () => {
  const store = new LoyaltyStore()
  await store.createGiftCard('site-a', 'PARTIAL123', 1000)
  assert.equal(await store.redeemGiftCard('site-a', 'PARTIAL123', 300), true)
  assert.equal((await store.getGiftCard('site-a', 'PARTIAL123'))?.balanceCents, 700)
  const results = await Promise.all([
    store.redeemGiftCard('site-a', 'PARTIAL123', 700),
    store.redeemGiftCard('site-a', 'PARTIAL123', 700),
  ])
  assert.equal(results.filter(Boolean).length, 1)
  assert.equal((await store.getGiftCard('site-a', 'PARTIAL123'))?.balanceCents, 0)
  assert.equal((await store.getGiftCard('site-a', 'PARTIAL123'))?.status, 'redeemed')
  assert.equal(await store.redeemGiftCard('site-a', 'PARTIAL123', 1), false)
})
