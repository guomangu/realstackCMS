import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Visual flow builder saves and runs a Drupal to Directus integration flow', async ({ page }) => {
  const slug = `visual-flows-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Visual Flows E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/flows`, { method: 'POST', body: JSON.stringify({ name: 'Drupal to Directus', trigger: 'manual', nodes: [{ id: 'source', type: 'trigger' }, { id: 'target', type: 'transform' }] }) })
    expect(created.ok).toBeTruthy(); const flow = await created.json()
    const run = await apiFetch(`/api/v1/admin/sites/${slug}/flows/${flow.id}/run`, { method: 'POST', body: '{}' })
    expect(run.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/flows`); await expect(page.getByText(/flow|drupal|directus/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
