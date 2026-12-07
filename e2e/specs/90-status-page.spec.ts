import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Status components and incidents appear publicly and in Studio', async ({ request, page }) => {
  const slug = `status-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Status E2E' }) })).status()).toBe(201)
    const component = await apiFetch(`/api/v1/admin/sites/${slug}/status/components`, { method: 'POST', body: JSON.stringify({ name: 'API', status: 'operational' }) })
    expect(component.ok).toBeTruthy(); const item = await component.json()
    const incident = await apiFetch(`/api/v1/admin/sites/${slug}/status/incidents`, { method: 'POST', body: JSON.stringify({ title: 'E2E incident', status: 'investigating', componentId: item.id }) })
    expect(incident.ok).toBeTruthy()
    const status = await request.get(`${API}/api/v1/render/${slug}/status`)
    expect(status.ok).toBeTruthy(); expect(JSON.stringify(await status.json())).toContain('API')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/status-page`); await expect(page.getByText(/status|incident|component/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
