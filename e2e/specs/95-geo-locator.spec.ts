import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Geo locator publishes locations and supports public nearby search', async ({ request, page }) => {
  const slug = `geo-locator-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Geo Locator E2E' }) })).status()).toBe(201)
    const location = await apiFetch(`/api/v1/admin/sites/${slug}/locations`, { method: 'POST', body: JSON.stringify({ name: 'E2E Place', address: '1 Test Street', latitude: 48.8566, longitude: 2.3522, published: true }) })
    expect(location.ok).toBeTruthy()
    const nearby = await request.get(`${API}/api/v1/render/${slug}/locations/nearby?lat=48.8566&lng=2.3522&radiusKm=10`)
    expect(nearby.ok).toBeTruthy(); expect(JSON.stringify(await nearby.json())).toContain('E2E Place')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/locations`); await expect(page.getByText(/location|place|map/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
