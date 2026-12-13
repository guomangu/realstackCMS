import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { loginFirstE2EUser, withSiteGuFixture } from '../helpers-sitegu-fixture'

test('authenticated siteGu flow and webhook routes render without browser errors', async ({ page }) => {
  await withSiteGuFixture(async slug => {
    const runtimeErrors = trackPageErrors(page)
    const consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`) })
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`)
    })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })

    await loginFirstE2EUser(page)

    for (const route of ['flows', 'api-keys', 'webhooks', 'webhook-portal']) {
      await page.goto(`/studio/${slug}/${route}`)
      await expect(page).toHaveURL(new RegExp(`/studio/${slug}/${route}(?:[/?#]|$)`))
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    await page.goto(`/studio/${slug}/canvas`)
    await expect(page.locator('main').first()).toBeVisible()
    await page.goto(`/s/${slug}/`)
    await expect(page.getByRole('textbox', { name: 'Rechercher sur le site' })).toBeVisible()
    expect(runtimeErrors).toEqual([])
    expect(consoleErrors).toEqual([])
    expect(networkErrors).toEqual([])
  })
})
