import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Brand kit assets and tokens are available publicly and in Studio', async ({ request, page }) => {
  const slug = `brand-kit-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Brand Kit E2E' }) })).status()).toBe(201)
    const kit = await apiFetch(`/api/v1/admin/sites/${slug}/brand-kit`, { method: 'PUT', body: JSON.stringify({ name: 'E2E Brand', logoUrl: 'https://example.test/logo.svg', colors: { primary: '#123456' }, fonts: ['Arial'] }) })
    expect(kit.ok).toBeTruthy()
    const publicKit = await request.get(`${API}/api/v1/render/${slug}/brand-kit`)
    expect(publicKit.ok).toBeTruthy(); expect(JSON.stringify(await publicKit.json())).toContain('#123456')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/brand-kit`); await expect(page.getByText(/brand|logo|color/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
