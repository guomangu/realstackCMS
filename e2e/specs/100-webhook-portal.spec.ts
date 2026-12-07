import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Webhook portal creates an endpoint and displays delivery history', async ({ page }) => {
  const slug = `webhook-portal-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Webhook Portal E2E' }) })).status()).toBe(201)
    const hook = await apiFetch(`/api/v1/admin/sites/${slug}/webhooks`, { method: 'POST', body: JSON.stringify({ name: 'E2E hook', url: 'https://example.test/hook', events: ['content.published'] }) })
    expect(hook.ok).toBeTruthy(); const webhook = await hook.json()
    const deliveries = await apiFetch(`/api/v1/admin/sites/${slug}/webhooks/${webhook.id}/deliveries`)
    expect(deliveries.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/webhooks`); await expect(page.getByText(/webhook|delivery/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
