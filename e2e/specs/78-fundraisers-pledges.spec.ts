import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Fundraisers record public pledges and update raised totals', async ({ request, page }) => {
  const slug = `fundraiser-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Fundraiser E2E' }) })).status()).toBe(201)
    const fundraiserResponse = await apiFetch(`/api/v1/admin/sites/${slug}/fundraisers`, { method: 'POST', body: JSON.stringify({ title: 'E2E Campaign', goalCents: 50000, status: 'published' }) })
    expect(fundraiserResponse.ok).toBeTruthy(); const fundraiser = await fundraiserResponse.json()
    const pledge = await request.post(`${API}/api/v1/render/${slug}/fundraisers/${fundraiser.id}/pledges`, { data: { name: 'Supporter', email: 'supporter@example.test', amountCents: 5000 } })
    expect([200, 201]).toContain(pledge.status())
    const current = await request.get(`${API}/api/v1/render/${slug}/fundraisers/${fundraiser.id}`)
    expect(current.ok).toBeTruthy(); expect((await current.json()).raisedCents).toBeGreaterThanOrEqual(5000)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/fundraisers`); await expect(page.getByText(/fundraiser|campaign|pledge/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
