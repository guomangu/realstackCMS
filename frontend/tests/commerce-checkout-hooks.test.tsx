import { afterEach, describe, expect, it, vi } from 'vitest'
import { checkoutPublicCart, createAdminCoupon } from '../src/cms/api/cms-commerce-client'
import { cmsWebhooks } from '../src/cms/api/cms-webhooks-client'
import { createAdminApiKey, getAdminApiUsage } from '../src/cms/api/cms-apikeys-client'

afterEach(() => vi.unstubAllGlobals())
const ok = (payload: unknown) => Promise.resolve(new Response(JSON.stringify(payload), { status: 200 }))

describe('Commerce checkout, edge hooks and scoped API keys', () => {
  it('creates a coupon and checks out with it', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ id: 'coupon-1', orderNumber: 'O-1' }))
    vi.stubGlobal('fetch', fetchMock)
    await createAdminCoupon('demo', { code: 'SAVE10', percentOff: 10 })
    await checkoutPublicCart('demo', { items: [{ productId: 'p1', quantity: 1 }], couponCode: 'SAVE10', email: 'test@example.test' })
    expect(fetchMock.mock.calls.map(([url]) => url)).toEqual(expect.arrayContaining([expect.stringContaining('/commerce/coupons'), expect.stringContaining('/checkout')]))
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ couponCode: 'SAVE10' })
  })

  it('creates an edge hook and reads scoped-key usage', async () => {
    const fetchMock = vi.fn().mockImplementation(() => ok({ id: 'hook-1', scopes: ['content:read'] }))
    vi.stubGlobal('fetch', fetchMock)
    await cmsWebhooks.create('demo', { url: 'https://hooks.example.test', events: ['content.published'] })
    await createAdminApiKey('demo', { name: 'Reader', scopes: ['content:read'] })
    await getAdminApiUsage('demo')
    expect(fetchMock.mock.calls.map(([url]) => String(url))).toEqual(expect.arrayContaining([
      expect.stringContaining('/webhooks'), expect.stringContaining('/api-keys'), expect.stringContaining('/usage'),
    ]))
    expect(JSON.parse(fetchMock.mock.calls[1][1].body)).toMatchObject({ scopes: ['content:read'] })
  })
})
