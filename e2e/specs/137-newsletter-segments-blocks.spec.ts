import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'

test('authenticated siteGu email builder and CRM audience routes load without errors', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL
  const password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email, 'NEON_TESTER_ADMIN_EMAIL is required').toBeTruthy()
  expect(password, 'NEON_TESTER_ADMIN_PASSWORD is required').toBeTruthy()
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
  await emailField.fill(''); await emailField.fill(email!)
  await passwordField.fill(''); await passwordField.fill(password!)
  await expect(emailField).toHaveValue(email!)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio(?:\/|$)/)
  await page.goto('/studio/sitegu/emails')
  await expect(page.locator('main').first()).toBeVisible()
  await expect(page.locator('h1').first()).toBeVisible()
  await page.getByPlaceholder('Objet de l’e-mail').fill('QA newsletter preview')
  await page.getByRole('button', { name: 'button', exact: true }).click()
  await page.getByPlaceholder('Texte du bloc').fill('Read the update')
  await page.getByPlaceholder('URL HTTPS du bouton').fill('https://example.test/news')
  await page.getByRole('button', { name: 'Ajouter le bloc' }).click()
  await page.route('**/api/v1/admin/sites/sitegu/email-templates', route => route.request().method() === 'POST'
    ? route.fulfill({ status: 201, contentType: 'application/json', body: JSON.stringify({ id: 'qa-campaign', slug: 'qa-newsletter-preview', subject: 'QA newsletter preview', htmlBody: '', textBody: '' }) })
    : route.continue())
  await page.getByRole('button', { name: 'Créer la campagne' }).click()
  await expect(page.getByPlaceholder('Objet de l’e-mail')).toHaveValue('')
  await page.getByRole('link', { name: 'CRM', exact: true }).click()
  await expect(page).toHaveURL(/\/studio\/sitegu\/crm(?:[/?#]|$)/)
  await expect(page.locator('main').first()).toBeVisible()
  await expect(page.locator('h1').first()).toBeVisible()
  await page.getByPlaceholder('Filtrer par tag').fill('weekly')
  await expect(page.getByPlaceholder('Filtrer par tag')).toHaveValue('weekly')
  expect(runtimeErrors).toEqual([])
  expect(consoleErrors).toEqual([])
  expect(networkErrors).toEqual([])
})
