import { test, expect } from '@playwright/test'
import { API, registerFirstUser, seedDemo, trackPageErrors } from '../helpers'

test.beforeAll(async () => { await registerFirstUser(); await seedDemo() })
test('Studio zero-to-production parity routes', async ({ page }) => {
  const errors = trackPageErrors(page), failures: string[] = []
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
  const site = await page.request.get(`${API}/api/v1/admin/sites/demo`)
  const routes = ['/entities', '/components', '/media', '/workflows', '/audit-logs', '/transfer', '/end-users', '/settings', '/team', '/releases']
  for (const route of routes) {
    await page.goto(`/studio/demo${route}`); await expect(page.locator('h1').first()).toBeVisible()
    await expect(page.locator('main').first()).toBeVisible()
  }
  expect(site.ok()).toBeTruthy(); expect(failures).toEqual([]); expect(errors).toEqual([])
})
