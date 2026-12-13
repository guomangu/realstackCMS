import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('AI llms/schema/macro APIs and siteGu AI Studio route work without errors', async ({ page }) => {
  const slug = `quickstart-${Date.now().toString(36)}`
  try {
    await registerFirstUser()
    const llms = await apiFetch('/api/v1/ai/llms.txt')
    expect(llms.ok).toBeTruthy(); expect(await llms.text()).toMatch(/AI|CMS|schema/i)
    const schema = await apiFetch('/api/v1/ai/schema-pack')
    expect(schema.ok).toBeTruthy(); expect(JSON.stringify(await schema.json()).length).toBeGreaterThan(10)
    const macro = await apiFetch('/api/v1/ai/blueprint/macro', { method: 'POST', headers: { 'Idempotency-Key': slug }, body: JSON.stringify({ site: { slug, name: 'Quickstart Site' }, recipes: ['wiki-knowledge'] }) })
    expect([200, 201]).toContain(macro.status()); expect(JSON.stringify(await macro.json())).toContain(slug)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('requestfailed', req => { if (req.url().includes('/api/') && req.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(req.url()) })
    page.on('response', res => { if (res.url().includes('/api/') && res.status() >= 400) networkErrors.push(`${res.status()} ${res.url()}`) })
    const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
    expect(email).toBeTruthy(); expect(password).toBeTruthy()
    await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!); await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${slug}/ai`)
    await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator('h1').first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally {
    const deleted = await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' })
    if (!deleted.ok && deleted.status() !== 404) throw new Error(`Quickstart site cleanup failed: ${deleted.status()}`)
  }
})
