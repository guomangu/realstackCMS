import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('API mapper defines a field mapping and previews mapped data', async ({ page }) => {
  const slug = `api-mapper-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'API Mapper E2E' }) })).status()).toBe(201)
    const mapping = await apiFetch(`/api/v1/admin/sites/${slug}/api-mappings`, { method: 'POST', body: JSON.stringify({ name: 'Contact mapping', source: 'external', fields: { full_name: 'name', email_address: 'email' } }) })
    expect(mapping.ok).toBeTruthy(); const item = await mapping.json()
    const preview = await apiFetch(`/api/v1/admin/sites/${slug}/api-mappings/${item.id}/preview`, { method: 'POST', body: JSON.stringify({ payload: { full_name: 'E2E Contact', email_address: 'contact@example.test' } }) })
    expect(preview.ok).toBeTruthy(); expect(JSON.stringify(await preview.json())).toContain('E2E Contact')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/api-mapper`); await expect(page.getByText(/mapper|mapping|field/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
