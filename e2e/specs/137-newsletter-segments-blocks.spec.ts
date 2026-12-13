import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { loginFirstE2EUser, withSiteGuFixture } from '../helpers-sitegu-fixture'

test('authenticated siteGu email builder and CRM audience routes load without errors', async ({ page }) => {
  await withSiteGuFixture(async slug => {
    const runtimeErrors = trackPageErrors(page)
    const consoleErrors: string[] = [], networkErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('requestfailed', request => {
      if (request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(`${request.failure()?.errorText} ${request.url()}`)
    })
    page.on('response', response => { if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
    await loginFirstE2EUser(page)
    await page.goto(`/studio/${slug}/emails`)
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/emails(?:[/?#]|$)`))
    await expect(page.getByRole('heading', { name: 'Campagnes e-mail', exact: true })).toBeVisible()
    await expect(page.locator('main').first()).toBeVisible()
    await expect(page.locator('h1').first()).toBeVisible()
    await page.getByPlaceholder('Objet de l’e-mail').fill('QA newsletter preview')
    await page.getByRole('button', { name: 'button', exact: true }).click()
    await page.getByPlaceholder('Texte du bloc').fill('Read the update')
    await page.getByPlaceholder('URL HTTPS du bouton').fill('https://example.test/news')
    await page.getByRole('button', { name: 'Ajouter le bloc' }).click()
    await page.route(`**/api/v1/admin/sites/${slug}/email-templates`, route => route.request().method() === 'POST'
      ? route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'qa-campaign', slug: 'qa-newsletter-preview', subject: 'QA newsletter preview', htmlBody: '', textBody: '' }) })
      : route.continue())
    await page.getByRole('button', { name: 'Créer la campagne' }).click()
    await expect(page.getByPlaceholder('Objet de l’e-mail')).toHaveValue('')
    await page.getByRole('link', { name: 'CRM', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/crm(?:[/?#]|$)`))
    await expect(page.getByRole('heading', { name: 'CRM et newsletters', exact: true })).toBeVisible()
    await expect(page.locator('main').first()).toBeVisible()
    await expect(page.locator('h1').first()).toBeVisible()
    await page.getByPlaceholder('Filtrer par tag').fill('weekly')
    await expect(page.getByPlaceholder('Filtrer par tag')).toHaveValue('weekly')
    expect(runtimeErrors).toEqual([])
    expect(consoleErrors).toEqual([])
    expect(networkErrors).toEqual([])
  })
})
