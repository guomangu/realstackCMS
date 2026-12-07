import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Consent management exposes a banner and stores public preferences', async ({ request, page }) => {
  const slug = `consent-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Consent E2E' }) })).status()).toBe(201)
    const config = await apiFetch(`/api/v1/admin/sites/${slug}/consent`, { method: 'PUT', body: JSON.stringify({ enabled: true, categories: ['necessary', 'analytics', 'marketing'] }) })
    expect(config.ok).toBeTruthy()
    const saved = await request.post(`${API}/api/v1/render/${slug}/consent`, { data: { necessary: true, analytics: false, marketing: false } })
    expect(saved.ok).toBeTruthy()
    const current = await request.get(`${API}/api/v1/render/${slug}/consent`)
    expect(current.ok).toBeTruthy(); expect(JSON.stringify(await current.json())).toContain('analytics')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/consent`); await expect(page.getByText(/consent|privacy|cookie/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
