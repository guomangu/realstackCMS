import { test, expect } from '@playwright/test'
import { readdirSync } from 'node:fs'
import { trackPageErrors } from '../helpers'
import { craftSidebarGroups } from '../../frontend/src/cms/studio/craft-sidebar-data'

test.setTimeout(180_000)
test('all linked siteGu Studio pages follow the Craft CMS 5 shell without errors', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL is required').toBeTruthy(); expect(password, 'NEON_TESTER_ADMIN_PASSWORD is required').toBeTruthy()
  const slug = 'sitegu', runtimeErrors = trackPageErrors(page), consoleErrors: string[] = [], apiErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} (${message.location().url})`) })
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 400) apiErrors.push(`${response.status()} ${response.url()}`) })
  page.on('requestfailed', request => { if (request.url().includes('/api/') && request.failure()?.errorText !== 'net::ERR_ABORTED') apiErrors.push(request.url()) })
  await page.goto('/login')
  const emailField = page.getByPlaceholder('vous@exemple.com'), passwordField = page.getByPlaceholder('••••••••')
  await emailField.fill(''); await emailField.fill(email!); await passwordField.fill(''); await passwordField.fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio(?:\/|$)/)
  const screens = readdirSync('frontend/src/app/studio/[siteSlug]').filter(file => file.endsWith('.tsx') && !file.startsWith('_')).map(file => file === 'index.tsx' ? `/studio/${slug}` : `/studio/${slug}/${file.slice(0, -4)}`)
  const pending = new Set([...screens, ...craftSidebarGroups(slug).flatMap(group => group.items.map(item => `/studio/${slug}/${item.route}`))]), visited = new Set<string>()
  while (pending.size) {
    const route = pending.values().next().value as string; pending.delete(route)
    if (visited.has(route)) continue
    visited.add(route); await page.goto(route)
    await expect(page.locator('main').first()).toBeVisible(); await expect(page.locator('h1').first()).toBeVisible()
    const sidebar = page.getByTestId('craft-sidebar'); await expect(sidebar).toBeVisible()
    const shell = page.locator('#studio-main'); await expect(shell).toContainText('Studio'); await expect(shell).toContainText(slug)
    const collapsed = sidebar.locator('button[aria-expanded="false"]')
    while (await collapsed.count()) await collapsed.first().click()
    const hrefs = await sidebar.locator('a[href]').evaluateAll(links => links.map(link => (link as HTMLAnchorElement).getAttribute('href') ?? ''))
    for (const href of hrefs) {
      const path = new URL(href, page.url()).pathname
      if (path.startsWith(`/studio/${slug}`) && !visited.has(path)) pending.add(path)
    }
  }
  expect(visited.size).toBeGreaterThan(1)
  expect(runtimeErrors).toEqual([]); expect(consoleErrors).toEqual([]); expect(apiErrors).toEqual([])
})
