import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { loginFirstE2EUser, withSiteGuFixture } from '../helpers-sitegu-fixture'

test('authenticated siteGu modules load without browser or network errors', async ({ page }) => {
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

    await loginFirstE2EUser(page)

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
