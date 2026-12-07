import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Feature flags evaluate publicly and GDPR export requests are accepted', async ({ request, page }) => {
  const slug = `flags-gdpr-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Flags GDPR E2E' }) })).status()).toBe(201)
    const flagResponse = await apiFetch(`/api/v1/admin/sites/${slug}/flags`, { method: 'POST', body: JSON.stringify({ key: 'new-dashboard', name: 'New dashboard', enabled: true, rolloutPct: 100 }) })
    expect(flagResponse.ok).toBeTruthy()
    const evaluation = await request.get(`${API}/api/v1/render/${slug}/flags`)
    expect(evaluation.ok).toBeTruthy(); expect(JSON.stringify(await evaluation.json())).toContain('new-dashboard')
    const gdpr = await request.post(`${API}/api/v1/render/${slug}/gdpr/export`, { data: { email: 'privacy@example.test' } })
    expect([200, 201, 202]).toContain(gdpr.status())
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/flags`); await expect(page.getByText(/flag|feature/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
