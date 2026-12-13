import assert from 'node:assert/strict'
import { it } from 'node:test'
import { and, eq, inArray } from 'drizzle-orm'
import { Hono } from 'hono'
import { getDb } from '../src/db/client.js'
import { cmsGiftCardLedger } from '../src/db/schema-gift-card-ledger.js'
import { cmsLoyaltyGiftCards, cmsLoyaltyLedger } from '../src/db/schema-loyalty.js'
import { cmsSites } from '../src/db/schema/sites.js'
import { createDrizzleSiteStore } from '../src/cms/admin/site-store.drizzle.js'
import { LoyaltyPgStore } from '../src/cms/loyalty/loyalty-pg-store.js'
import { createLoyaltyRouter } from '../src/routes/cms-loyalty-routes.js'
import { registerErrorHandlers } from '../src/lib/errors.js'

export function registerLoyaltyPgIntegrationTest() {
  it('PostgreSQL loyalty persists, isolates tenants and redeems atomically', async () => {
    const sites = createDrizzleSiteStore(), db = getDb(), suffix = `${process.pid}-${Date.now().toString(36)}`
    const slugA = `p31-a-${suffix}`, slugB = `p31-b-${suffix}`
    let siteA: { id: string } | undefined, siteB: { id: string } | undefined
    try {
      siteA = await sites.create({ slug: slugA, name: 'P31 Loyalty A' })
      siteB = await sites.create({ slug: slugB, name: 'P31 Loyalty B' })
      await verifyGiftCardPersistence(siteA.id, siteB.id, slugA, slugB)
      await verifyPointsPersistence(siteA.id)
    } finally {
      const ids = [siteA?.id, siteB?.id].filter((id): id is string => Boolean(id))
      if (ids.length) {
        await db.delete(cmsGiftCardLedger).where(inArray(cmsGiftCardLedger.siteId, ids))
        await db.delete(cmsLoyaltyGiftCards).where(inArray(cmsLoyaltyGiftCards.siteId, ids))
        await db.delete(cmsLoyaltyLedger).where(inArray(cmsLoyaltyLedger.siteId, ids))
        await db.delete(cmsSites).where(inArray(cmsSites.id, ids))
      }
    }
  })
}

async function verifyGiftCardPersistence(siteA: string, siteB: string, slugA: string, slugB: string) {
  const store = new LoyaltyPgStore(getDb()), code = `P31-CARD-${Date.now().toString(36)}`
  const created = await store.createGiftCard(siteA, code, 1200)
  assert.equal(created.code, code)
  assert.equal('codeHash' in created, false)
  assert.equal('code_hash' in created, false)
  const restarted = new LoyaltyPgStore(getDb())
  assert.equal((await restarted.getGiftCard(siteA, code))?.balanceCents, 1200)
  assert.equal(await restarted.getGiftCard(siteB, code), null)
  assert.equal(await restarted.redeemGiftCard(siteB, code, 200), false)
  assert.equal((await restarted.getGiftCard(siteA, code))?.balanceCents, 1200)
  const app = new Hono()
  app.route('/', createLoyaltyRouter({ store: restarted, sites: createDrizzleSiteStore() }))
  registerErrorHandlers(app)
  assert.equal((await app.request(`/api/v1/render/${slugB}/loyalty/gift-cards/${code}`)).status, 404)
  const crossRedeem = await app.request(`/api/v1/render/${slugB}/loyalty/redeem`, {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ code, amountCents: 200 }),
  })
  assert.equal(crossRedeem.status, 409)
  assert.equal((await app.request(`/api/v1/render/${slugA}/loyalty/gift-cards/${code}`)).status, 200)
  assert.equal(await restarted.redeemGiftCard(siteA, code, 200), true)
  assert.equal((await restarted.getGiftCard(siteA, code))?.balanceCents, 1000)
  assert.equal(await restarted.redeemGiftCard(siteA, code, 1000), true)
  assert.equal((await restarted.getGiftCard(siteA, code))?.status, 'redeemed')
  assert.equal(await restarted.redeemGiftCard(siteA, code, 1), false)
  const rows = await getDb().select().from(cmsGiftCardLedger).where(and(eq(cmsGiftCardLedger.siteId, siteA), eq(cmsGiftCardLedger.cardId, created.id)))
  assert.equal(rows.filter((row) => row.kind === 'redeem').length, 2)
  assert.equal((await restarted.listGiftCards(siteA)).every((row) => !('code' in row) && !('codeHash' in row) && !('code_hash' in row)), true)
  await verifyConcurrentRedemption(siteA)
}

async function verifyConcurrentRedemption(siteId: string) {
  const code = `P31-RACE-${Date.now().toString(36)}`
  await new LoyaltyPgStore(getDb()).createGiftCard(siteId, code, 1000)
  const results = await Promise.all([
    new LoyaltyPgStore(getDb()).redeemGiftCard(siteId, code, 700),
    new LoyaltyPgStore(getDb()).redeemGiftCard(siteId, code, 700),
  ])
  assert.equal(results.filter(Boolean).length, 1)
  assert.equal((await new LoyaltyPgStore(getDb()).getGiftCard(siteId, code))?.balanceCents, 300)
}

async function verifyPointsPersistence(siteId: string) {
  const first = new LoyaltyPgStore(getDb())
  await first.adjustPoints(siteId, 'member-1', 17, 'integration')
  const restarted = new LoyaltyPgStore(getDb())
  assert.equal((await restarted.getAccount(siteId, 'member-1')).points, 17)
  assert.equal((await restarted.listLedger(siteId, 'member-1')).length, 1)
}
