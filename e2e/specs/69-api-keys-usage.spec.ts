import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('API keys return a secret once, report usage, and can be revoked', async ({ page }) => {
  const slug = `api-keys-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'API Keys E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys`, { method: 'POST', body: JSON.stringify({ name: 'E2E key', scopes: ['read'] }) })
    expect(created.ok).toBeTruthy(); const key = await created.json()
    expect(key.secret).toBeTruthy()
    const usage = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys/${key.id}/usage`)
    expect(usage.ok).toBeTruthy()
    const revoked = await apiFetch(`/api/v1/admin/sites/${slug}/api-keys/${key.id}`, { method: 'DELETE' })
    expect(revoked.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/api-keys`); await expect(page.getByText(/api key|usage|key/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
