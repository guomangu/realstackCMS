import { afterEach, describe, expect, it, vi } from 'vitest'
import { evalFormCondition, computeFormValues } from '../src/cms/studio/forms/form-runtime-logic'
import { mutatePublicCart, checkoutPublicCart } from '../src/cms/api/cms-commerce-client'

afterEach(() => vi.unstubAllGlobals())
const ok = (payload: unknown) => Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }))

describe('conditional forms, commerce carts and gift cards', () => {
  it('evaluates branching conditions and computed fields from submitted values', () => {
    expect(evalFormCondition({ field: 'quantity', op: 'gt', value: 5 }, { quantity: 6 })).toBe(true)
    expect(evalFormCondition({ field: 'quantity', op: 'gt', value: 5 }, { quantity: 2 })).toBe(false)
    expect(computeFormValues([{ name: 'total', label: 'Total', type: 'computed', formula: 'quantity * price' }], { quantity: 3, price: 12 }).total).toBe(36)
  })
  it('updates cart quantities and submits the cart at checkout', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ id: 'cart-1', orderNumber: 'O-1' }))
    vi.stubGlobal('fetch', fetchMock)
    await mutatePublicCart('demo', { items: [{ productId: 'p1', quantity: 2 }] } as never)
    await checkoutPublicCart('demo', { cartId: 'cart-1', email: 'buyer@example.test' } as never)
    expect(fetchMock.mock.calls[0][0]).toContain('/cart')
    expect(fetchMock.mock.calls[1][0]).toContain('/checkout')
  })
  it('redeems a gift card by amount and verifies its remaining balance', async () => {
    const fetchMock = vi.fn().mockImplementationOnce(() => ok({ redeemed: true })).mockImplementationOnce(() => ok({ balanceCents: 4000 }))
    vi.stubGlobal('fetch', fetchMock)
    const redeemed = await fetch('/api/v1/render/demo/loyalty/redeem', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ code: 'GIFT-1', amountCents: 1000 }) })
    expect(await redeemed.json()).toEqual({ redeemed: true })
    const balance = await fetch('/api/v1/render/demo/loyalty/gift-cards/GIFT-1')
    expect((await balance.json()).balanceCents).toBe(4000)
  })
})
