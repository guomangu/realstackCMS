import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('External entities can be linked and rendered publicly', async ({ request, page }) => {
  const slug = `external-entities-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'External Entities E2E' }) })).status()).toBe(201)
    const external = await apiFetch(`/api/v1/admin/sites/${slug}/external-entities`, { method: 'POST', body: JSON.stringify({ source: 'directus', externalId: 'ext-e2e-1', entityType: 'article', title: 'External E2E', url: 'https://example.test/article', published: true }) })
    expect(external.ok).toBeTruthy(); const entity = await external.json()
    const listing = await request.get(`${API}/api/v1/render/${slug}/external-entities`)
    expect(listing.ok).toBeTruthy(); expect(JSON.stringify(await listing.json())).toContain('External E2E')
    const detail = await request.get(`${API}/api/v1/render/${slug}/external-entities/${entity.id}`)
    expect(detail.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/external-entities`); await expect(page.getByText(/external|entity|directus/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
