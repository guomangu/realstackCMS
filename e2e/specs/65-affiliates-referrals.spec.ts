import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Affiliate referrals track conversions and calculate commission', async ({ request, page }) => {
  const slug = `affiliate-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Affiliate E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/affiliates`, { method: 'POST', body: JSON.stringify({ name: 'E2E Partner', email: 'partner@example.test', commissionPct: 10 }) })
    expect(response.ok).toBeTruthy(); const affiliate = await response.json()
    const conversion = await request.post(`${API}/api/v1/render/${slug}/affiliates/convert`, { data: { referralCode: affiliate.code, orderId: 'e2e-order', amountCents: 10000 } })
    expect(conversion.ok).toBeTruthy(); const result = await conversion.json()
    expect(result.commissionCents).toBe(1000)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/affiliates`); await expect(page.getByText(/affiliate|commission/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
