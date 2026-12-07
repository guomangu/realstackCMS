import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Digital licenses can be issued and validated publicly', async ({ request, page }) => {
  const slug = `licenses-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Licenses E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/licenses`, { method: 'POST', body: JSON.stringify({ productName: 'E2E Product', ownerEmail: 'owner@example.test', seats: 3 }) })
    expect(response.ok).toBeTruthy(); const license = await response.json()
    const validation = await request.get(`${API}/api/v1/render/${slug}/licenses/${license.key}/validate`)
    expect(validation.ok).toBeTruthy(); expect(JSON.stringify(await validation.json())).toMatch(/valid/i)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/licenses`); await expect(page.getByText(/license|key/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
