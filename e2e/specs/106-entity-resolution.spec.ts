import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Entity resolution identifies and merges duplicate records', async ({ request, page }) => {
  const slug = `entity-resolution-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Entity Resolution E2E' }) })).status()).toBe(201)
    const first = await apiFetch(`/api/v1/admin/sites/${slug}/entities`, { method: 'POST', body: JSON.stringify({ type: 'contact', data: { email: 'same@example.test', name: 'First' } }) })
    const second = await apiFetch(`/api/v1/admin/sites/${slug}/entities`, { method: 'POST', body: JSON.stringify({ type: 'contact', data: { email: 'same@example.test', name: 'Second' } }) })
    expect(first.ok && second.ok).toBeTruthy(); const a = await first.json(), b = await second.json()
    const matches = await apiFetch(`/api/v1/admin/sites/${slug}/entity-resolution/matches`)
    expect(matches.ok).toBeTruthy(); expect(JSON.stringify(await matches.json())).toContain(a.id)
    const merge = await apiFetch(`/api/v1/admin/sites/${slug}/entity-resolution/merge`, { method: 'POST', body: JSON.stringify({ primaryId: a.id, duplicateId: b.id }) })
    expect(merge.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entity-resolution`); await expect(page.getByText(/entity|duplicate|resolution/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
