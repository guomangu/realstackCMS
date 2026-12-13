import { Hono } from 'hono'
import { z } from 'zod'
import type { LoyaltyStore } from '../cms/loyalty/loyalty-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { allowAllAuthorizer, type Authorizer } from '../cms/auth/authorizer.js'
import { ApiError } from '../lib/errors.js'

export function createLoyaltyRouter(deps: {
  store: LoyaltyStore
  sites: SiteStore
  authorizer?: Authorizer
}) {
  const router = new Hono()
  const auth = deps.authorizer ?? allowAllAuthorizer
  const base = '/api/v1/admin/sites/:siteSlug/loyalty'
  const site = async (slug: string) => {
    const found = await deps.sites.findBySlug(slug)
    if (!found) throw new ApiError(404, 'SITE_NOT_FOUND', 'Site not found')
    return found
  }

  router.get(`${base}/gift-cards`, async (c) => {
    await auth.authorize(c, 'sites:read')
    const currentSite = await site(c.req.param('siteSlug'))
    return c.json({ items: await deps.store.listGiftCards(currentSite.id) })
  })

  router.post(`${base}/gift-cards`, async (c) => {
    await auth.authorize(c, 'sites:write')
    const currentSite = await site(c.req.param('siteSlug'))
    const input = z.object({ code: z.string().min(4), balanceCents: z.number().int().positive() })
      .parse(await c.req.json())
    try {
      return c.json(await deps.store.createGiftCard(currentSite.id, input.code, input.balanceCents), 201)
    } catch (error) {
      if (String(error).includes('Gift card already exists')) {
        throw new ApiError(409, 'GIFT_CARD_EXISTS', 'Ce code cadeau existe déjà.')
      }
      throw error
    }
  })

  router.get(`${base}/ledger`, async (c) => {
    await auth.authorize(c, 'sites:read')
    const currentSite = await site(c.req.param('siteSlug'))
    return c.json({ items: await deps.store.listLedger(currentSite.id, c.req.query('account')) })
  })

  router.post(`${base}/points`, async (c) => {
    await auth.authorize(c, 'sites:write')
    const currentSite = await site(c.req.param('siteSlug'))
    const input = z.object({ account: z.string().min(1), points: z.number().int(), reason: z.string().optional() })
      .parse(await c.req.json())
    return c.json(await deps.store.adjustPoints(currentSite.id, input.account, input.points, input.reason), 201)
  })

  router.get('/api/v1/render/:siteSlug/loyalty/balance', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const account = z.string().min(1).default('anonymous').parse(c.req.query('account'))
    return c.json(await deps.store.getAccount(currentSite.id, account))
  })

  router.get('/api/v1/render/:siteSlug/loyalty/wallet', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const account = z.string().min(1).default('anonymous').parse(c.req.query('account'))
    return c.json(await deps.store.getAccount(currentSite.id, account))
  })

  router.post('/api/v1/render/:siteSlug/loyalty/redeem', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const input = z.object({ code: z.string().min(1), amountCents: z.number().int().positive() })
      .parse(await c.req.json())
    const redeemed = await deps.store.redeemGiftCard(currentSite.id, input.code, input.amountCents)
    if (!redeemed) throw new ApiError(409, 'REDEMPTION_FAILED', 'Gift card cannot be redeemed')
    return c.json({ redeemed: true })
  })

  router.get('/api/v1/render/:siteSlug/loyalty/gift-cards/:code', async (c) => {
    const currentSite = await site(c.req.param('siteSlug'))
    const card = await deps.store.getGiftCard(currentSite.id, c.req.param('code'))
    if (!card) throw new ApiError(404, 'GIFT_CARD_NOT_FOUND', 'Not found')
    return c.json({ id: card.id, code: card.code, balanceCents: card.balanceCents, status: card.status })
  })

  return router
}
