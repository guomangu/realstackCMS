import { Hono } from 'hono'
import { createHmac, timingSafeEqual } from 'node:crypto'
import { z } from 'zod'
import type { CommerceStore } from '../cms/commerce/commerce-store.js'
import type { SiteStore } from '../cms/admin/site-store.js'
import { checkout } from '../cms/commerce/commerce-checkout-service.js'
import { ApiError } from '../lib/errors.js'

const Cart = z.object({ cartToken: z.string().min(1), items: z.array(z.object({ productId: z.string(), quantity: z.number().int().positive() })), couponCode: z.string().optional() })
const missingSite = () => new ApiError(404, 'SITE_NOT_FOUND', 'Site introuvable.')
export function createCommercePublicRouter(d: { commerce: CommerceStore; sites: SiteStore }): Hono {
  const r = new Hono()
  const site = async (slug: string) => {
    const found = await d.sites.findBySlug(slug)
    if (!found) throw missingSite()
    return found
  }
  r.get('/api/v1/render/:siteSlug/products', async c => {
    const s = await site(c.req.param('siteSlug'))
    return c.json({ items: (await d.commerce.listProducts(s.id)).filter(p => p.status === 'published') })
  })
  r.post('/api/v1/render/:siteSlug/cart', async c => {
    const s = await site(c.req.param('siteSlug')), b = Cart.parse(await c.req.json())
    const cart = await d.commerce.mutateCart(s.id, b.cartToken, b.items, b.couponCode)
    const subtotalCents = cart.items.reduce((n, i) => n + i.priceCents * i.quantity, 0)
    return c.json({ cart, subtotalCents, totalCents: subtotalCents, currency: cart.currency })
  })
  const createCheckout = async (siteSlug: string, body: unknown) => {
    const s = await site(siteSlug)
    const b = z.object({ cartToken: z.string().min(1), email: z.string().email(), idempotencyKey: z.string().min(1).max(200).optional() }).parse(body)
    try { return checkout({ store: d.commerce }, { siteId: s.id, ...b, idempotencyKey: b.idempotencyKey ?? `cart:${b.cartToken}` }) }
    catch (error) { throw new ApiError(400, 'CHECKOUT_INVALID', error instanceof Error ? error.message : 'Checkout invalide.') }
  }
  r.post('/api/v1/render/:siteSlug/checkout', async c => c.json(await createCheckout(c.req.param('siteSlug'), await c.req.json()), 201))
  r.post('/api/v1/render/:siteSlug/commerce/checkout', async c => c.json(await createCheckout(c.req.param('siteSlug'), await c.req.json()), 201))
  r.post('/api/v1/render/:siteSlug/webhooks/payment', async c => {
    const raw = await c.req.text(), sig = c.req.header('x-commerce-signature') || ''
    const secret = process.env.COMMERCE_WEBHOOK_SECRET || (process.env.NODE_ENV === 'test' ? 'test-commerce-secret' : '')
    if (!secret) throw new ApiError(503, 'WEBHOOK_SECRET_UNAVAILABLE', 'Webhook secret unavailable.')
    const expected = createHmac('sha256', secret).update(raw).digest('hex')
    try { if (!timingSafeEqual(Buffer.from(sig, 'hex'), Buffer.from(expected, 'hex'))) throw Error() }
    catch { throw new ApiError(401, 'INVALID_SIGNATURE', 'Invalid signature.') }
    const s = await site(c.req.param('siteSlug'))
    const b = z.object({ orderId: z.string(), status: z.enum(['paid', 'refunded', 'failed']) }).parse(JSON.parse(raw))
    await (d.commerce.recordPaymentWebhook as any)(b.orderId, b.status, s.id)
    return c.json({ accepted: true })
  })
  return r
}
