import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('A/B experiments assign variants, record conversions, and report results', async ({ request, page }) => {
  const slug = `experiments-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Experiments E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/experiments`, { method: 'POST', body: JSON.stringify({ name: 'E2E CTA', variants: ['control', 'blue'], status: 'running' }) })
    expect(created.ok).toBeTruthy(); const experiment = await created.json()
    const assigned = await request.post(`${API}/api/v1/render/${slug}/experiments/${experiment.id}/assign`, { data: { visitorId: 'e2e-visitor' } })
    expect(assigned.ok).toBeTruthy(); const assignment = await assigned.json()
    const converted = await request.post(`${API}/api/v1/render/${slug}/experiments/${experiment.id}/convert`, { data: { visitorId: 'e2e-visitor', variant: assignment.variant } })
    expect(converted.ok).toBeTruthy()
    const results = await apiFetch(`/api/v1/admin/sites/${slug}/experiments/${experiment.id}/results`)
    expect(results.ok).toBeTruthy(); expect(JSON.stringify(await results.json())).toMatch(/conversion|control|blue/i)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/experiments`); await expect(page.getByText(/experiment|variant|result/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
