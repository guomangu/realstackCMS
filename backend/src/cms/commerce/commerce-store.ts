import { randomUUID } from 'node:crypto'; import { calculateCouponDiscount } from './commerce-checkout-service.js'
export type ProductRecord = {
  id: string; siteId: string; slug: string; title: string; description?: string | null
  priceCents: number; currency: string; stock: number; sku?: string | null
  status: 'draft' | 'published'; meta?: Record<string, unknown>
}
export type CouponRecord = { id: string; siteId: string; code: string; percentOff: number; discountType?: 'percent' | 'fixed'; discountValue?: number; active: boolean }
export type CartItem = { productId: string; quantity: number; priceCents: number; title: string }
export type CartRecord = {
  id: string; siteId: string; cartToken: string; currency: string; couponCode?: string | null
  items: CartItem[]; status: 'active' | 'converted'
}
export type OrderRecord = {
  id: string; siteId: string; orderNumber: string; cartId?: string | null; customerEmail: string
  items: CartItem[]; subtotalCents: number; discountCents: number; totalCents: number
  currency: string; paymentProvider: string; paymentStatus: 'pending' | 'paid' | 'refunded' | 'failed'
  status: 'pending' | 'confirmed' | 'fulfilled' | 'cancelled'
  idempotencyKey?: string | null
}
export interface CommerceStore {
  listProducts(siteId: string): Promise<ProductRecord[]>; upsertProduct(product: ProductRecord): Promise<ProductRecord>
  createCoupon(coupon: CouponRecord): Promise<CouponRecord>; getCoupon(siteId: string, code: string): Promise<CouponRecord | null>
  getCart(siteId: string, token: string): Promise<CartRecord | null>
  mutateCart(siteId: string, token: string, items: { productId: string; quantity: number }[], couponCode?: string): Promise<CartRecord>
  createOrder(siteId: string, token: string, email: string, idempotencyKey?: string): Promise<OrderRecord>
  findOrderByIdempotencyKey(siteId: string, key: string): Promise<OrderRecord | null>; listOrders(siteId: string): Promise<OrderRecord[]>
  updateOrderStatus(siteId: string, id: string, status: OrderRecord['status']): Promise<OrderRecord | null>
  recordPaymentWebhook(orderId: string, status: OrderRecord['paymentStatus'], siteId?: string): Promise<void>
}
export class InMemoryCommerceStore implements CommerceStore {
  products: ProductRecord[] = []
  coupons: CouponRecord[] = []
  carts: CartRecord[] = []
  orders: OrderRecord[] = []
  async listProducts(siteId: string) { return this.products.filter((product) => product.siteId === siteId) }
  async upsertProduct(product: ProductRecord) {
    if (!Number.isSafeInteger(product.priceCents) || product.priceCents < 0 || !Number.isSafeInteger(product.stock) || product.stock < 0) throw new Error('Invalid product price or stock')
    this.products = this.products.filter((item) => item.siteId !== product.siteId || item.slug !== product.slug)
    this.products.push(product)
    return product
  }
  async createCoupon(coupon: CouponRecord) { calculateCouponDiscount(0, coupon); this.coupons.push(coupon); return coupon }
  async getCoupon(siteId: string, code: string) { return this.coupons.find((c) => c.siteId === siteId && c.code.toLowerCase() === code.toLowerCase() && c.active) ?? null }
  async findOrderByIdempotencyKey(siteId: string, key: string) { return this.orders.find((o) => o.siteId === siteId && o.idempotencyKey === key) ?? null }
  async getCart(siteId: string, token: string) {
    return this.carts.find((cart) => cart.siteId === siteId && cart.cartToken === token) ?? null
  }
  async mutateCart(siteId: string, token: string, items: { productId: string; quantity: number }[], couponCode?: string) {
    let cart = await this.getCart(siteId, token)
    if (!cart) {
      cart = { id: randomUUID(), siteId, cartToken: token, currency: 'EUR', items: [], status: 'active' }
      this.carts.push(cart)
    }
    cart.items = items.map((item) => {
      const product = this.products.find((row) => row.id === item.productId && row.siteId === siteId && row.status === 'published')
      if (!product || item.quantity < 1 || item.quantity > product.stock) throw new Error('Invalid product quantity')
      return { productId: product.id, quantity: item.quantity, priceCents: product.priceCents, title: product.title }
    })
    cart.couponCode = couponCode
    return cart
  }
  async createOrder(siteId: string, token: string, email: string, idempotencyKey?: string) {
    if (idempotencyKey) { const prior = await this.findOrderByIdempotencyKey(siteId, idempotencyKey); if (prior) return prior }
    const cart = await this.getCart(siteId, token)
    if (!cart || cart.status !== 'active' || !cart.items.length) throw new Error('Cart is empty or converted')
    const requested = new Map<string, number>()
    for (const item of cart.items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity)
    const products = new Map<string, ProductRecord>()
    for (const [productId, quantity] of requested) {
      const product = this.products.find((row) => row.id === productId && row.siteId === siteId && row.status === 'published')
      if (!product || !Number.isSafeInteger(product.priceCents) || product.priceCents < 0 || quantity > product.stock) throw new Error('Product unavailable')
      products.set(productId, product)
    }
    const items = cart.items.map((item) => {
      const product = products.get(item.productId)!
      return { ...item, priceCents: product.priceCents, title: product.title }
    })
    for (const [productId, quantity] of requested) products.get(productId)!.stock -= quantity
    const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
    const coupon = cart.couponCode ? await this.getCoupon(siteId, cart.couponCode) : null
    if (cart.couponCode && !coupon) throw new Error('Coupon is invalid or inactive')
    if (!Number.isSafeInteger(subtotalCents)) throw new Error('Cart total is invalid')
    const discountCents = calculateCouponDiscount(subtotalCents, coupon)
    const order: OrderRecord = {
      id: randomUUID(), siteId, orderNumber: String(Date.now()), cartId: cart.id, idempotencyKey: idempotencyKey ?? null,
      customerEmail: email, items, subtotalCents, discountCents, totalCents: subtotalCents - discountCents,
      currency: cart.currency, paymentProvider: 'manual', paymentStatus: 'pending', status: 'pending',
    }
    this.orders.push(order)
    cart.status = 'converted'
    return order
  }
  async listOrders(siteId: string) { return this.orders.filter((order) => order.siteId === siteId) }
  async updateOrderStatus(siteId: string, id: string, status: OrderRecord['status']) { const order = this.orders.find((row) => row.siteId === siteId && row.id === id); if (order) order.status = status; return order ?? null }
  async recordPaymentWebhook(orderId: string, status: OrderRecord['paymentStatus'], siteId?: string) {
    const order = this.orders.find((row) => row.id === orderId && (!siteId || row.siteId === siteId))
    if (order) order.paymentStatus = status
  }
}
