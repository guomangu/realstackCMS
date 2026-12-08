import { randomUUID } from 'node:crypto'
import { and, eq, gte, sql } from 'drizzle-orm'
import { cmsProducts, cmsCoupons, cmsCarts, cmsOrders } from '../../db/schema-commerce.js'
import type { CommerceStore, ProductRecord, CouponRecord, CartRecord, OrderRecord } from './commerce-store.js'
import { calculateCouponDiscount } from './commerce-checkout-service.js'

export class PgCommerceStore implements CommerceStore {
  constructor(private db: any) {}
  async listProducts(siteId: string): Promise<ProductRecord[]> {
    return this.db.select().from(cmsProducts).where(eq(cmsProducts.siteId, siteId))
  }
  async upsertProduct(product: ProductRecord): Promise<ProductRecord> {
    if (!Number.isSafeInteger(product.priceCents) || product.priceCents < 0 || !Number.isSafeInteger(product.stock) || product.stock < 0) throw new Error('Invalid product price or stock')
    const [existing] = await this.db.select().from(cmsProducts)
      .where(and(eq(cmsProducts.siteId, product.siteId), eq(cmsProducts.slug, product.slug)))
    if (existing) return (await this.db.update(cmsProducts).set(product).where(eq(cmsProducts.id, existing.id)).returning())[0]
    return (await this.db.insert(cmsProducts).values(product).returning())[0]
  }
  async createCoupon(coupon: CouponRecord): Promise<CouponRecord> {
    calculateCouponDiscount(0, coupon)
    return (await this.db.insert(cmsCoupons).values(coupon).returning())[0]
  }
  async getCoupon(siteId: string, code: string): Promise<CouponRecord | null> {
    return (await this.db.select().from(cmsCoupons).where(and(eq(cmsCoupons.siteId, siteId), eq(cmsCoupons.code, code), eq(cmsCoupons.active, true))))[0] ?? null
  }
  async findOrderByIdempotencyKey(siteId: string, key: string): Promise<OrderRecord | null> {
    return (await this.db.select().from(cmsOrders).where(and(eq(cmsOrders.siteId, siteId), eq(cmsOrders.idempotencyKey, key))))[0] ?? null
  }
  async getCart(siteId: string, token: string): Promise<CartRecord | null> {
    const [cart] = await this.db.select().from(cmsCarts)
      .where(and(eq(cmsCarts.siteId, siteId), eq(cmsCarts.cartToken, token)))
    return cart ?? null
  }
  async mutateCart(siteId: string, token: string, items: { productId: string; quantity: number }[], couponCode?: string): Promise<CartRecord> {
    const products = await this.listProducts(siteId)
    const resolved = items.map((item) => {
      const product = products.find((row) => row.id === item.productId && row.status === 'published')
      if (!product || item.quantity < 1 || item.quantity > product.stock) throw new Error('Invalid product quantity')
      return { productId: product.id, quantity: item.quantity, priceCents: product.priceCents, title: product.title }
    })
    const old = await this.getCart(siteId, token)
    const values = { items: resolved, couponCode }
    if (old) return (await this.db.update(cmsCarts).set(values).where(eq(cmsCarts.id, old.id)).returning())[0]
    return (await this.db.insert(cmsCarts).values({ siteId, cartToken: token, ...values }).returning())[0]
  }
  async createOrder(siteId: string, token: string, email: string, idempotencyKey?: string): Promise<OrderRecord> {
    try { return await this.db.transaction(async (tx: any) => {
      if (idempotencyKey) { const [prior] = await tx.select().from(cmsOrders).where(and(eq(cmsOrders.siteId, siteId), eq(cmsOrders.idempotencyKey, idempotencyKey))); if (prior) return prior }
      const [storedCart] = await tx.select().from(cmsCarts)
        .where(and(eq(cmsCarts.siteId, siteId), eq(cmsCarts.cartToken, token)))
      if (!storedCart || storedCart.status !== 'active') throw new Error('Cart not found or converted')
      const [cart] = await tx.update(cmsCarts).set({ status: 'converted' })
        .where(and(eq(cmsCarts.id, storedCart.id), eq(cmsCarts.siteId, siteId), eq(cmsCarts.status, 'active')))
        .returning()
      if (!cart) throw new Error('Cart was already converted')
      const cartItems = cart.items as CartRecord['items']
      if (!cartItems?.length) throw new Error('Cart is empty')
      const items = []
      for (const item of cartItems) {
        const [product] = await tx.update(cmsProducts)
          .set({ stock: sql`${cmsProducts.stock} - ${item.quantity}`, updatedAt: new Date() })
          .where(and(eq(cmsProducts.id, item.productId), eq(cmsProducts.siteId, siteId), eq(cmsProducts.status, 'published'), gte(cmsProducts.stock, item.quantity)))
          .returning()
        if (!product) throw new Error('Product unavailable')
        items.push({ productId: product.id, quantity: item.quantity, priceCents: product.priceCents, title: product.title })
      }
      const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
      if (!Number.isSafeInteger(subtotalCents)) throw new Error('Cart total is invalid')
      const [coupon] = cart.couponCode ? await tx.select().from(cmsCoupons)
        .where(and(eq(cmsCoupons.siteId, siteId), eq(cmsCoupons.code, cart.couponCode), eq(cmsCoupons.active, true))) : []
      if (cart.couponCode && !coupon) throw new Error('Coupon is invalid or inactive')
      const discountCents = calculateCouponDiscount(subtotalCents, coupon)
      const order: OrderRecord = {
        id: randomUUID(), siteId, orderNumber: String(Date.now()), cartId: cart.id, idempotencyKey: idempotencyKey ?? null, customerEmail: email,
        items, subtotalCents, discountCents, totalCents: subtotalCents - discountCents,
        currency: cart.currency, paymentProvider: 'manual', paymentStatus: 'pending', status: 'pending',
      }
      return (await tx.insert(cmsOrders).values(order).returning())[0]
    }) } catch (error) {
      if (idempotencyKey) { const prior = await this.findOrderByIdempotencyKey(siteId, idempotencyKey); if (prior) return prior }
      throw error
    }
  }
  async listOrders(siteId: string): Promise<OrderRecord[]> {
    return this.db.select().from(cmsOrders).where(eq(cmsOrders.siteId, siteId))
  }
  async updateOrderStatus(siteId: string, id: string, status: OrderRecord['status']): Promise<OrderRecord | null> {
    return (await this.db.update(cmsOrders).set({ status })
      .where(and(eq(cmsOrders.siteId, siteId), eq(cmsOrders.id, id))).returning())[0] ?? null
  }
  async recordPaymentWebhook(orderId: string, status: OrderRecord['paymentStatus'], siteId?: string): Promise<void> {
    const where = siteId ? and(eq(cmsOrders.id, orderId), eq(cmsOrders.siteId, siteId)) : eq(cmsOrders.id, orderId)
    await this.db.update(cmsOrders).set({ paymentStatus: status }).where(where)
  }
}
