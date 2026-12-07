import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Data importers validate and process an uploaded CSV payload', async ({ page }) => {
  const slug = `importers-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Importers E2E' }) })).status()).toBe(201)
    const imported = await apiFetch(`/api/v1/admin/sites/${slug}/importers/csv`, { method: 'POST', body: JSON.stringify({ entity: 'contacts', csv: 'name,email\nE2E,import@example.test', dryRun: false }) })
    expect(imported.ok).toBeTruthy(); const result = await imported.json()
    expect(result.imported ?? result.created ?? result.count).toBeGreaterThanOrEqual(1)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/importers`); await expect(page.getByText(/import|csv|data/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
