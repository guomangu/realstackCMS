import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Loyalty points and gift cards support public redemption', async ({ request, page }) => {
  const slug = `loyalty-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Loyalty E2E' }) })).status()).toBe(201)
    const giftCode = `E2E-GIFT-${slug}`
    const cardResponse = await apiFetch(`/api/v1/admin/sites/${slug}/loyalty/gift-cards`, { method: 'POST', body: JSON.stringify({ code: giftCode, balanceCents: 5000 }) })
    expect(cardResponse.status()).toBe(201); const card = await cardResponse.json()
    const redeemed = await request.post(`${API}/api/v1/render/${slug}/loyalty/redeem`, { data: { code: card.code, amountCents: 1000 } })
    expect(redeemed.ok).toBeTruthy()
    const balance = await request.get(`${API}/api/v1/render/${slug}/loyalty/gift-cards/${card.code}`)
    expect(balance.ok).toBeTruthy(); expect((await balance.json()).balanceCents).toBe(4000)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
    await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${slug}/loyalty`)
    await expect(page.getByText(/loyalty|gift.?card|points/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
