import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { withSiteGuFixture } from '../helpers-sitegu-fixture'

test('authenticated siteGu modules load without browser or network errors', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL is required').toBeTruthy()
  expect(password, 'NEON_TESTER_ADMIN_PASSWORD is required').toBeTruthy()

  await withSiteGuFixture(async slug => {
    const runtimeErrors = trackPageErrors(page)
    const consoleErrors: string[] = []
    const networkErrors: string[] = []
    page.on('console', message => {
      if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`)
    })
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') {
        networkErrors.push(`${request.failure()?.errorText} ${request.url()}`)
      }
    })
    page.on('response', response => {
      if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`)
    })

    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill(email!)
    await page.getByPlaceholder('••••••••').fill(password!)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).not.toHaveURL(/\/login(?:\?|$)/)

    for (const route of ['emails', 'knowledge', 'bookings', 'commerce', 'api-keys']) {
      await page.goto(`/studio/${slug}/${route}`)
      await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}(?:[/?#]|$)`))
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    expect(runtimeErrors).toEqual([])
    expect(consoleErrors).toEqual([])
    expect(networkErrors).toEqual([])
  })
})
