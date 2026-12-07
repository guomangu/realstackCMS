import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Event automations run rules, log executions, and render in studio', async ({ request, page }) => {
  const slug = `automation-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Automation E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/automations`, { method: 'POST', body: JSON.stringify({
      name: 'Published document analytics', event: 'doc.published', trigger: 'doc.published', action: 'analytics_event', enabled: true,
    }) })
    expect(created.ok).toBeTruthy()
    const trigger = await apiFetch(`/api/v1/admin/sites/${slug}/automations/test`, { method: 'POST', body: JSON.stringify({ event: 'doc.published', payload: { documentId: 'e2e-doc' } }) })
    expect(trigger.ok).toBeTruthy()
    const logs = await apiFetch(`/api/v1/admin/sites/${slug}/automations/logs`)
    expect(logs.ok).toBeTruthy(); expect(JSON.stringify(await logs.json())).toContain('doc.published')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/automations`); await expect(page.getByText(/automation|rule/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
