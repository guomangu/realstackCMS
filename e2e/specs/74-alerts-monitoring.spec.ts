import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Monitoring alert rules generate and acknowledge events', async ({ page }) => {
  const slug = `alerts-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Alerts E2E' }) })).status()).toBe(201)
    const ruleResponse = await apiFetch(`/api/v1/admin/sites/${slug}/alerts/rules`, { method: 'POST', body: JSON.stringify({ name: 'Error threshold', metric: 'errors', threshold: 1, enabled: true }) })
    expect(ruleResponse.ok).toBeTruthy(); const rule = await ruleResponse.json()
    const eventResponse = await apiFetch(`/api/v1/admin/sites/${slug}/alerts/events`, { method: 'POST', body: JSON.stringify({ ruleId: rule.id, metric: 'errors', value: 2 }) })
    expect(eventResponse.ok).toBeTruthy(); const event = await eventResponse.json()
    const ack = await apiFetch(`/api/v1/admin/sites/${slug}/alerts/events/${event.id}/acknowledge`, { method: 'POST', body: '{}' })
    expect(ack.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/alerts`); await expect(page.getByText(/alert|monitor/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
