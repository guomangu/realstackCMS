import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Classified listings accept and expose public inquiries to admins', async ({ request, page }) => {
  const slug = `classifieds-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Classifieds E2E' }) })).status()).toBe(201)
    const listingResponse = await apiFetch(`/api/v1/admin/sites/${slug}/classifieds`, { method: 'POST', body: JSON.stringify({ title: 'E2E Listing', description: 'For sale', priceCents: 5000, status: 'published' }) })
    expect(listingResponse.ok).toBeTruthy(); const listing = await listingResponse.json()
    const inquiry = await request.post(`${API}/api/v1/render/${slug}/classifieds/${listing.id}/inquiries`, { data: { name: 'Buyer', email: 'buyer@example.test', message: 'Still available?' } })
    expect([200, 201]).toContain(inquiry.status())
    const inquiries = await apiFetch(`/api/v1/admin/sites/${slug}/classifieds/inquiries`)
    expect(inquiries.ok).toBeTruthy(); expect(JSON.stringify(await inquiries.json())).toContain('Still available?')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/classifieds`); await expect(page.getByText(/classified|listing|inquiry/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
