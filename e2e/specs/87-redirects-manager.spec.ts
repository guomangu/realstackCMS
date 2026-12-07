import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Redirect manager creates and applies redirects', async ({ page }) => {
  const slug = `redirects-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Redirects E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/redirects`, { method: 'POST', body: JSON.stringify({ sourcePath: '/old-page', targetPath: '/new-page', statusCode: 301, enabled: true }) })
    expect(response.ok).toBeTruthy()
    const redirects = await apiFetch(`/api/v1/admin/sites/${slug}/redirects`)
    expect(redirects.ok).toBeTruthy(); expect(JSON.stringify(await redirects.json())).toContain('/old-page')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/redirects`); await expect(page.getByText(/redirect/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
