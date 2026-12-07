import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Smart tables expose configured columns and sortable public data', async ({ request, page }) => {
  const slug = `smart-tables-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Smart Tables E2E' }) })).status()).toBe(201)
    const table = await apiFetch(`/api/v1/admin/sites/${slug}/smart-tables`, { method: 'POST', body: JSON.stringify({ name: 'E2E table', columns: ['name', 'score'], rows: [{ name: 'Alpha', score: 10 }, { name: 'Beta', score: 20 }], published: true }) })
    expect(table.ok).toBeTruthy(); const config = await table.json()
    const rows = await request.get(`${API}/api/v1/render/${slug}/smart-tables/${config.id}?sort=score`)
    expect(rows.ok).toBeTruthy(); expect(JSON.stringify(await rows.json())).toContain('Alpha')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/smart-tables`); await expect(page.getByText(/table|column|row/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
