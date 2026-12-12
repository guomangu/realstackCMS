import { test, expect } from '@playwright/test'
import { API, trackPageErrors } from '../helpers'

test('unified Craft Studio modules share ScreenShell and CraftSidebar without client errors', async ({ page }) => {
  const slug = `craft-modules-${Date.now().toString(36)}`
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set NEON_TESTER_ADMIN_EMAIL and NEON_TESTER_ADMIN_PASSWORD to run this local UI smoke test.')
  const login = await fetch(`${API}/api/v1/auth/login`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email, password }) })
  expect(login.status).toBe(200)
  const { accessToken } = await login.json() as { accessToken: string }
  const seed = (path: string, body: unknown) => fetch(`${API}${path}`, { method: 'POST', headers: { authorization: `Bearer ${accessToken}`, 'content-type': 'application/json' }, body: JSON.stringify(body) })
  expect((await seed('/api/v1/admin/sites', { slug, name: 'Craft unified modules' })).status).toBe(201)
  const runtime: string[] = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('requestfailed', request => { if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`) })
  page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
  try {
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email)
    await page.getByPlaceholder('••••••••').fill(password)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    for (const route of ['commerce', 'crm', 'flows', 'social', 'utilities', 'settings', 'graphql']) {
      await page.goto(`/studio/${slug}/${route}`)
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.getByTestId('craft-sidebar')).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    expect(runtime).toEqual([]); expect(consoleErrors).toEqual([]); expect(networkErrors).toEqual([])
  } finally {
    await fetch(`${API}/api/v1/admin/sites/${slug}`, { method: 'DELETE', headers: { authorization: `Bearer ${accessToken}` } })
  }
})
