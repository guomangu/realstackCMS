import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'

test('Smart Tables and the Craft command palette work without browser errors', async ({ page }) => {
  const errors = trackPageErrors(page), consoleErrors: string[] = [], apiErrors: string[] = []
  page.on('console', (message) => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('requestfailed', (request) => { if (request.url().includes('/api/') && request.failure()?.errorText !== 'net::ERR_ABORTED') apiErrors.push(request.url()) })
  page.on('response', (response) => { if (response.url().includes('/api/') && response.status() >= 400) apiErrors.push(`${response.status()} ${response.url()}`) })
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(email!)
  await page.getByPlaceholder('••••••••').fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
  await page.goto('/studio/sitegu/smart-tables')
  await expect(page.getByRole('heading', { name: 'Tables intelligentes' })).toBeVisible()
  await page.getByPlaceholder('Nom de table').fill(`QA table ${Date.now()}`)
  await page.getByRole('button', { name: 'Créer une table' }).click()
  await page.getByPlaceholder('Filtrer les lignes').fill('Alpha')
  await page.getByRole('button', { name: 'Exporter le filtre en CSV' }).click()
  await page.keyboard.press('Control+k')
  const palette = page.getByRole('dialog', { name: 'Search Studio features' })
  await expect(palette).toBeVisible()
  await palette.getByLabel('Search Studio features').fill('smart')
  await expect(palette.getByText(/Tables intelligentes/i).first()).toBeVisible()
  expect(errors).toEqual([]); expect(consoleErrors).toEqual([]); expect(apiErrors).toEqual([])
})
