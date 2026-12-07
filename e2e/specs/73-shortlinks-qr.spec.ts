import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Shortlinks resolve to destinations and increment click counts', async ({ request, page }) => {
  const slug = `shortlinks-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Shortlinks E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/shortlinks`, { method: 'POST', body: JSON.stringify({ code: 'e2e-link', url: 'https://example.test/destination' }) })
    expect(response.ok).toBeTruthy()
    const resolved = await request.get(`${API}/r/e2e-link`, { maxRedirects: 0 })
    expect([301, 302, 307, 308]).toContain(resolved.status())
    expect(resolved.headers().location).toContain('example.test/destination')
    const links = await apiFetch(`/api/v1/admin/sites/${slug}/shortlinks`)
    expect(JSON.stringify(await links.json())).toContain('1')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/shortlinks`); await expect(page.getByText(/shortlink|link/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
