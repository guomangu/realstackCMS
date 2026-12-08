import type { CartItem, CommerceStore, CouponRecord, OrderRecord, ProductRecord } from './commerce-store.js'

export interface CheckoutTotals { items: CartItem[]; subtotalCents: number; discountCents: number; totalCents: number }
export function calculateCheckout(items: { productId: string; quantity: number }[], products: ProductRecord[], coupon?: CouponRecord | null): CheckoutTotals {
  if (!items.length) throw new Error('Cart cannot be empty')
  const resolved = items.map((item) => {
    const product = products.find((candidate) => candidate.id === item.productId && candidate.status === 'published')
    if (!product || !Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > product.stock) throw new Error('Invalid product or quantity')
    return { productId: product.id, quantity: item.quantity, priceCents: product.priceCents, title: product.title }
  })
  const subtotalCents = resolved.reduce((sum, item) => sum + item.priceCents * item.quantity, 0)
  if (!Number.isSafeInteger(subtotalCents)) throw new Error('Cart total is invalid')
  let discountCents = 0
  if (coupon) {
    if (!coupon.active) throw new Error('Coupon is inactive')
    const value = coupon.discountValue ?? coupon.percentOff
    if (coupon.discountType === 'fixed') { if (!Number.isInteger(value) || value <= 0) throw new Error('Invalid fixed coupon'); discountCents = Math.min(value, subtotalCents) }
    else { if (!Number.isFinite(value) || value <= 0 || value > 100) throw new Error('Invalid percent coupon'); discountCents = Math.floor(subtotalCents * value / 100) }
  }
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
  calculateCheckout(cart.items, await deps.store.listProducts(input.siteId), coupon)
  return deps.store.createOrder(input.siteId, input.cartToken, input.email, input.idempotencyKey)
}
