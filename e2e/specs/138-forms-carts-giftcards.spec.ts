import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('form branching, cart checkout and gift-card redemption work end to end', async ({ request, page }) => {
  const slug = `forms-cart-gift-${Date.now().toString(36)}`, uid = 'branching-order'
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Forms Cart Gift E2E' }) })).status()).toBe(201)
    const form = await apiFetch(`/api/v1/admin/sites/${slug}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: 'Branching order', fields: [
      { name: 'quantity', label: 'Quantity', type: 'number', required: true },
      { name: 'vipNote', label: 'VIP note', type: 'text', showIf: { field: 'quantity', op: 'gt', value: 5 }, requiredIf: { field: 'quantity', op: 'gt', value: 5 } },
    ] }) })
    expect(form.ok).toBeTruthy()
    const submit = (data: Record<string, unknown>) => apiFetch(`/api/v1/forms/${slug}/${uid}/submissions`, { method: 'POST', body: JSON.stringify({ data }) })
    expect((await submit({ quantity: 6 })).status()).toBe(400)
    expect((await submit({ quantity: 6, vipNote: 'Eligible' })).ok).toBeTruthy()
    const productResponse = await apiFetch(`/api/v1/admin/sites/${slug}/commerce/products`, { method: 'POST', body: JSON.stringify({ name: 'Branching item', slug: 'branching-item', priceCents: 1200, currency: 'USD', status: 'published', published: true }) })
    expect(productResponse.ok).toBeTruthy(); const product = await productResponse.json()
    const cart = await request.post(`${API}/api/v1/render/${slug}/cart`, { data: { items: [{ productId: product.id, quantity: 2 }] } })
    expect(cart.ok()).toBeTruthy()
    const cardResponse = await apiFetch(`/api/v1/admin/sites/${slug}/gift-cards`, { method: 'POST', body: JSON.stringify({ code: 'BRANCH-GIFT', initialValueCents: 5000 }) })
    expect(cardResponse.ok).toBeTruthy(); const card = await cardResponse.json()
    const redeemed = await request.post(`${API}/api/v1/render/${slug}/gift-cards/${card.code}/redeem`, { data: { amountCents: 1000, email: 'member@example.test' } })
    expect(redeemed.ok()).toBeTruthy(); expect((await redeemed.json()).balanceCents).toBe(4000)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], apiErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 400) apiErrors.push(response.url()) })
    const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
    expect(email).toBeTruthy(); expect(password).toBeTruthy()
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${slug}/forms`)
    await expect(page.locator('main').first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(apiErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
