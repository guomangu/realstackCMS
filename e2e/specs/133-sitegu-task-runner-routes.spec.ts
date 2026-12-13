import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { withSiteGuFixture } from '../helpers-sitegu-fixture'

test('authenticated siteGu task runner and utility routes render cleanly', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL is required').toBeTruthy()
  expect(password, 'NEON_TESTER_ADMIN_PASSWORD is required').toBeTruthy()
  await withSiteGuFixture(async slug => {
    const runtimeErrors = trackPageErrors(page)
    const consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`)
    })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })

    await page.goto('/login')
    const emailField = page.getByPlaceholder('vous@exemple.com')
    const passwordField = page.getByPlaceholder('••••••••')
    await emailField.fill('')
    await emailField.fill(email!)
    await passwordField.fill('')
    await passwordField.fill(password!)
    await expect(emailField).toHaveValue(email!)
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio(?:\/|$)/)

    for (const route of ['task-runner', 'entries', 'utilities', 'transfer']) {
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
