import { randomUUID } from 'node:crypto'

export type ProductRecord = {
  id: string; siteId: string; slug: string; title: string; description?: string | null
  priceCents: number; currency: string; stock: number; sku?: string | null
  status: 'draft' | 'published'; meta?: Record<string, unknown>
}
export type CouponRecord = { id: string; siteId: string; code: string; percentOff: number; active: boolean }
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
}
export interface CommerceStore {
  listProducts(siteId: string): Promise<ProductRecord[]>
  upsertProduct(product: ProductRecord): Promise<ProductRecord>
  createCoupon(coupon: CouponRecord): Promise<CouponRecord>
  getCart(siteId: string, token: string): Promise<CartRecord | null>
  mutateCart(siteId: string, token: string, items: { productId: string; quantity: number }[], couponCode?: string): Promise<CartRecord>
  createOrder(siteId: string, token: string, email: string): Promise<OrderRecord>
  listOrders(siteId: string): Promise<OrderRecord[]>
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
    this.products = this.products.filter((item) => item.siteId !== product.siteId || item.slug !== product.slug)
    this.products.push(product)
    return product
  }
  async createCoupon(coupon: CouponRecord) { this.coupons.push(coupon); return coupon }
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
  async createOrder(siteId: string, token: string, email: string) {
    const cart = await this.getCart(siteId, token)
    if (!cart || cart.status !== 'active' || !cart.items.length) throw new Error('Cart is empty or converted')
    const requested = new Map<string, number>()
    for (const item of cart.items) requested.set(item.productId, (requested.get(item.productId) ?? 0) + item.quantity)
    const products = new Map<string, ProductRecord>()
    for (const [productId, quantity] of requested) {
      const product = this.products.find((row) => row.id === productId && row.siteId === siteId && row.status === 'published')
      if (!product || quantity > product.stock) throw new Error('Product unavailable')
      products.set(productId, product)
    }
    const items = cart.items.map((item) => {
      const product = products.get(item.productId)!
      return { ...item, priceCents: product.priceCents, title: product.title }
    })
    for (const [productId, quantity] of requested) products.get(productId)!.stock -= quantity
    const subtotalCents = items.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
    const coupon = this.coupons.find((row) => row.siteId === siteId && row.code === cart.couponCode && row.active)
    const discountCents = coupon ? Math.floor(subtotalCents * coupon.percentOff / 100) : 0
    const order: OrderRecord = {
      id: randomUUID(), siteId, orderNumber: String(Date.now()), cartId: cart.id,
      customerEmail: email, items, subtotalCents, discountCents, totalCents: subtotalCents - discountCents,
      currency: cart.currency, paymentProvider: 'manual', paymentStatus: 'pending', status: 'pending',
    }
    this.orders.push(order)
    cart.status = 'converted'
    return order
  }
  async listOrders(siteId: string) { return this.orders.filter((order) => order.siteId === siteId) }
  async updateOrderStatus(siteId: string, id: string, status: OrderRecord['status']) {
    const order = this.orders.find((row) => row.siteId === siteId && row.id === id)
    if (order) order.status = status
    return order ?? null
  }
  async recordPaymentWebhook(orderId: string, status: OrderRecord['paymentStatus'], siteId?: string) {
    const order = this.orders.find((row) => row.id === orderId && (!siteId || row.siteId === siteId))
    if (order) order.paymentStatus = status
  }
}
