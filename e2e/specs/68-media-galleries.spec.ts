import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Media galleries expose their items publicly', async ({ request, page }) => {
  const slug = `gallery-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Gallery E2E' }) })).status()).toBe(201)
    const galleryResponse = await apiFetch(`/api/v1/admin/sites/${slug}/galleries`, { method: 'POST', body: JSON.stringify({ title: 'E2E Gallery', slug: 'e2e-gallery', published: true }) })
    expect(galleryResponse.ok).toBeTruthy(); const gallery = await galleryResponse.json()
    const item = await apiFetch(`/api/v1/admin/sites/${slug}/galleries/${gallery.id}/items`, { method: 'POST', body: JSON.stringify({ title: 'Sample image', url: 'https://example.test/image.jpg', type: 'image' }) })
    expect(item.ok).toBeTruthy()
    const listing = await request.get(`${API}/api/v1/render/${slug}/galleries`)
    expect(listing.ok).toBeTruthy(); expect(JSON.stringify(await listing.json())).toContain('Sample image')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/galleries`); await expect(page.getByText(/gallery|media/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
