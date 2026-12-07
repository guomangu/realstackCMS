import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Headless commerce supports products, coupons, checkout, and admin orders', async ({ request, page }) => {
  const slug = `commerce-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Commerce E2E' }) })).status()).toBe(201)
    const productResponse = await apiFetch(`/api/v1/admin/sites/${slug}/commerce/products`, { method: 'POST', body: JSON.stringify({
      name: 'E2E Product', slug: 'e2e-product', description: 'Test product', priceCents: 2500, currency: 'USD', status: 'published', published: true,
    }) })
    expect(productResponse.ok).toBeTruthy()
    const product = await productResponse.json()
    const couponResponse = await apiFetch(`/api/v1/admin/sites/${slug}/commerce/coupons`, { method: 'POST', body: JSON.stringify({
      code: 'SAVE20', discountType: 'percent', discountValue: 20, isActive: true,
    }) })
    expect(couponResponse.ok).toBeTruthy()
    const listing = await request.get(`${API}/api/v1/render/${slug}/products`)
    expect(listing.status()).toBe(200); expect(JSON.stringify(await listing.json())).toContain('E2E Product')
    const cartResponse = await request.post(`${API}/api/v1/render/${slug}/cart`, { data: {
      items: [{ productId: product.id, quantity: 1 }], couponCode: 'SAVE20',
    } })
    expect(cartResponse.ok).toBeTruthy()
    const cart = await cartResponse.json()
    const checkout = await request.post(`${API}/api/v1/render/${slug}/checkout`, { data: {
      items: [{ productId: product.id, quantity: 1 }], couponCode: 'SAVE20', cartId: cart.id,
      email: 'commerce-e2e@example.test',
    } })
    expect(checkout.ok).toBeTruthy()
    const order = await checkout.json()
    expect(order.orderNumber).toBeTruthy(); expect(order.totalCents).toBe(2000)
    const orders = await apiFetch(`/api/v1/admin/sites/${slug}/commerce/orders`)
    expect(orders.status()).toBe(200); expect(JSON.stringify(await orders.json())).toContain(order.orderNumber)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/commerce`)
    await expect(page.getByText(/commerce|orders|products/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
