import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('B2B quote requests can be priced and accepted publicly', async ({ request, page }) => {
  const slug = `quotes-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Quotes E2E' }) })).status()).toBe(201)
    const requestResponse = await request.post(`${API}/api/v1/render/${slug}/quotes`, { data: { company: 'E2E Co', name: 'Buyer', email: 'buyer@example.test', details: '100 seats' } })
    expect([200, 201]).toContain(requestResponse.status()); const quote = await requestResponse.json()
    expect(quote.token).toBeTruthy()
    const updated = await apiFetch(`/api/v1/admin/sites/${slug}/quotes/${quote.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'sent', totalCents: 50000 }) })
    expect(updated.ok).toBeTruthy()
    const accepted = await request.post(`${API}/api/v1/render/${slug}/quotes/${quote.id}/accept`, { data: { token: quote.token } })
    expect(accepted.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/quotes`); await expect(page.getByText(/quote/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
