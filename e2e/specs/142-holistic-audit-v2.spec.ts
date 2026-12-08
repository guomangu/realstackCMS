import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'

test('public and Studio audit SEO/noindex, 404, responsive layout and browser health', async ({ request, page }) => {
  const slug = `audit-v2-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Holistic Audit V2' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'Audit Home', status: 'published', tree: [] }) })).ok).toBeTruthy()
    const publicPage = await request.get(`${API}/s/${slug}/`)
    expect(publicPage.status()).toBe(200)
    const html = await publicPage.text()
    expect(html).toContain('<title>'); expect(html).not.toMatch(/name="robots"[^>]*noindex/i)
    const missing = await request.get(`${API}/s/${slug}/not-found-audit`)
    expect(missing.status()).toBe(404)

    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('requestfailed', req => { if (req.url().includes('/api/') && req.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(req.url()) })
    page.on('response', res => { if (res.url().includes('/api/') && res.status() >= 400) networkErrors.push(`${res.status()} ${res.url()}`) })
    const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
    expect(email).toBeTruthy(); expect(password).toBeTruthy()
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${slug}/forms`)
    await expect(page.locator('main').first()).toBeVisible()
    const robots = await page.locator('meta[name="robots"]').getAttribute('content')
    expect(robots).toMatch(/noindex/i)
    for (const width of [375, 768, 1280]) {
      await page.setViewportSize({ width, height: 900 })
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true)
    }
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
