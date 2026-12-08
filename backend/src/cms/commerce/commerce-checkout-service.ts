import type { CartItem, CommerceStore, CouponRecord, OrderRecord, ProductRecord } from './commerce-store.js'

export interface CheckoutTotals { items: CartItem[]; subtotalCents: number; discountCents: number; totalCents: number }
export function calculateCouponDiscount(subtotalCents: number, coupon?: CouponRecord | null): number {
  if (!coupon) return 0
  if (!coupon.active || !Number.isSafeInteger(subtotalCents) || subtotalCents < 0) throw new Error('Invalid coupon or subtotal')
  const value = coupon.discountValue ?? coupon.percentOff
  if (coupon.discountType === 'fixed') { if (!Number.isSafeInteger(value) || value <= 0) throw new Error('Invalid fixed coupon'); return Math.min(value, subtotalCents) }
  if (!Number.isSafeInteger(value) || value <= 0 || value > 100) throw new Error('Invalid percent coupon')
  return Math.floor(subtotalCents * value / 100)
}
export function calculateCheckout(items: { productId: string; quantity: number }[], products: ProductRecord[], coupon?: CouponRecord | null, siteId?: string): CheckoutTotals {
  if (!items.length) throw new Error('Cart cannot be empty')
  const resolved = items.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId && candidate.status === 'published' && (!siteId || candidate.siteId === siteId))
    if (!product || !Number.isSafeInteger(product.priceCents) || product.priceCents < 0 || !Number.isSafeInteger(product.stock) || product.stock < 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1 || item.quantity > product.stock) throw new Error('Invalid product or quantity')
    return { productId: product.id, quantity: item.quantity, priceCents: product.priceCents, title: product.title }
  })
  const quantities = new Map<string, number>()
  for (const item of resolved) quantities.set(item.productId, (quantities.get(item.productId) ?? 0) + item.quantity)
  if ([...quantities].some(([id, quantity]) => quantity > products.find((product) => product.id === id && (!siteId || product.siteId === siteId))!.stock)) throw new Error('Requested quantity exceeds stock')
  const subtotalCents = resolved.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
  if (!Number.isSafeInteger(subtotalCents)) throw new Error('Cart total is invalid')
  const discountCents = calculateCouponDiscount(subtotalCents, coupon)
  return { items: resolved, subtotalCents, discountCents, totalCents: subtotalCents - discountCents }
}
export async function checkout(deps: { store: CommerceStore }, input: { siteId: string; cartToken: string; email: string; idempotencyKey: string }): Promise<OrderRecord> {
  if (!input.idempotencyKey.trim()) throw new Error('Idempotency key is required')
  const prior = await deps.store.findOrderByIdempotencyKey(input.siteId, input.idempotencyKey)
  if (prior) return prior
  const cart = await deps.store.getCart(input.siteId, input.cartToken)
  if (!cart || cart.status !== 'active') throw new Error('Active cart not found')
  const coupon = cart.couponCode ? await deps.store.getCoupon(input.siteId, cart.couponCode) : null
  if (cart.couponCode && !coupon) throw new Error('Coupon is invalid or inactive')
  calculateCheckout(cart.items, await deps.store.listProducts(input.siteId), coupon, input.siteId)
  return deps.store.createOrder(input.siteId, input.cartToken, input.email, input.idempotencyKey)
}
