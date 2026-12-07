import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('SEO and accessibility audit reports scores and issues', async ({ page }) => {
  const slug = `seo-audit-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'SEO Audit E2E' }) })).status()).toBe(201)
    const audit = await apiFetch(`/api/v1/admin/sites/${slug}/seo-audit`, { method: 'POST', body: JSON.stringify({ html: '<html><body><img src="x"></body></html>' }) })
    expect(audit.ok).toBeTruthy(); const result = await audit.json()
    expect(result.score).toBeGreaterThanOrEqual(0); expect(result.issues).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/seo-audit`); await expect(page.getByText(/seo|audit|accessibility/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
