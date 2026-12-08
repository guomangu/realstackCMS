import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'

test('Commerce checkout, edge hooks and API-key scopes work end to end', async ({ request, page }) => {
  const slug = `commerce-hooks-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const adminFetch = (path: string, init: RequestInit = {}) => apiFetch(path, { ...init, headers: { authorization: `Bearer ${accessToken}`, ...(init.headers as Record<string, string> ?? {}) } })
  try {
    expect((await adminFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Commerce Hooks E2E' }) })).status()).toBe(201)
    const productResponse = await adminFetch(`/api/v1/admin/sites/${slug}/commerce/products`, { method: 'POST', body: JSON.stringify({ title: 'Checkout item', slug: 'checkout-item', priceCents: 5000, currency: 'USD', stock: 5, status: 'published' }) })
    expect(productResponse.ok).toBeTruthy(); const product = await productResponse.json()
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/commerce/coupons`, { method: 'POST', body: JSON.stringify({ code: 'EDGE10', discountType: 'percent', discountValue: 10, active: true }) })).ok).toBeTruthy()
    const cartToken = `checkout-${Date.now()}`
    const cart = await request.post(`${API}/api/v1/render/${slug}/cart`, { data: { cartToken, items: [{ productId: product.id, quantity: 1 }], couponCode: 'EDGE10' } })
    expect(cart.ok()).toBeTruthy()
    const checkout = await request.post(`${API}/api/v1/render/${slug}/checkout`, { data: { cartToken, email, idempotencyKey: `order-${cartToken}` } })
    expect(checkout.ok()).toBeTruthy(); expect((await checkout.json()).totalCents).toBe(4500)
    const hook = await adminFetch(`/api/v1/admin/sites/${slug}/webhooks`, { method: 'POST', body: JSON.stringify({ name: 'Edge hook', url: 'https://example.com/hooks', events: ['content.published'] }) })
    expect(hook.ok).toBeTruthy(); const hookData = await hook.json()
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/webhooks/${hookData.id}/deliveries`)).ok).toBeTruthy()
    const key = await adminFetch(`/api/v1/admin/sites/${slug}/api-keys`, { method: 'POST', body: JSON.stringify({ name: 'Read only', scopes: ['content:read'] }) })
    expect(key.ok).toBeTruthy(); const keyData = await key.json(); expect(keyData.secret).toBeTruthy()
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/usage`)).ok).toBeTruthy()
    expect((await adminFetch(`/api/v1/admin/sites/${slug}/api-keys/${keyData.key.id}`, { method: 'DELETE' })).ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`) })
    page.on('requestfailed', req => { if (req.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${req.failure()?.errorText} ${req.url()}`) })
    page.on('response', res => { if (res.status() >= 400) networkErrors.push(`${res.status()} ${res.url()}`) })
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    for (const route of ['commerce', 'automations', 'audit-logs', 'api-keys']) {
      await page.goto(`/studio/${slug}/${route}`)
      await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator('h1').first()).toBeVisible()
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await adminFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
