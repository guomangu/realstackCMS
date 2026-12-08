import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'

test('all linked siteGu Studio pages follow the Craft CMS 5 shell without errors', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL is required').toBeTruthy(); expect(password, 'NEON_TESTER_ADMIN_PASSWORD is required').toBeTruthy()
  const slug = 'sitegu', runtimeErrors = trackPageErrors(page), consoleErrors: string[] = [], apiErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 400) apiErrors.push(`${response.status()} ${response.url()}`) })
  page.on('requestfailed', request => { if (request.url().includes('/api/') && request.failure()?.errorText !== 'net::ERR_ABORTED') apiErrors.push(request.url()) })
  await page.goto('/login')
  const emailField = page.getByPlaceholder('vous@exemple.com'), passwordField = page.getByPlaceholder('••••••••')
  await emailField.fill(''); await emailField.fill(email!); await passwordField.fill(''); await passwordField.fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio(?:\/|$)/)
  const pending = new Set([`/studio/${slug}`]), visited = new Set<string>()
  while (pending.size) {
    const route = pending.values().next().value as string; pending.delete(route)
    if (visited.has(route)) continue
    visited.add(route); await page.goto(route)
    await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator('h1').first()).toBeVisible()
    const sidebar = page.getByRole('navigation').first(); await expect(sidebar).toBeVisible()
    const breadcrumb = page.locator('[aria-label*="breadcrumb" i], [data-testid*="breadcrumb" i], nav ol').first()
    await expect(breadcrumb).toBeVisible()
    for (let i = 0; i < await sidebar.locator('button[aria-expanded="false"]').count(); i++) {
      await sidebar.locator('button[aria-expanded="false"]').nth(0).click()
    }
    const hrefs = await sidebar.locator('a[href]').evaluateAll(links => links.map(link => (link as HTMLAnchorElement).getAttribute('href') ?? ''))
    for (const href of hrefs) {
      const path = new URL(href, page.url()).pathname
      if (path.startsWith(`/studio/${slug}`) && !visited.has(path)) pending.add(path)
    }
  }
  expect(visited.size).toBeGreaterThan(1)
  expect(runtimeErrors).toEqual([]); expect(consoleErrors).toEqual([]); expect(apiErrors).toEqual([])
})
