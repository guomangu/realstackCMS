import { test, expect } from '@playwright/test'
import { trackPageErrors } from '../helpers'

test('Studio buttons, forms, cards, search and notification inbox stay accessible', async ({ page }) => {
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], networkErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(`${message.text()} ${message.location().url}`) })
  page.on('requestfailed', request => { if (request.url().includes('/api/') && request.failure()?.errorText !== 'net::ERR_ABORTED') networkErrors.push(request.url()) })
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) })
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(''); await page.getByPlaceholder('vous@exemple.com').fill(email!)
  await page.getByPlaceholder('••••••••').fill(''); await page.getByPlaceholder('••••••••').fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio(?:\/|$)/)
  for (const route of ['dashboard', 'forms', 'cards', 'smart-tables']) {
    const formsResponse = route === 'forms' ? page.waitForResponse(response => response.url().includes('/api/v1/admin/sites/sitegu/forms')) : null
    await page.goto(`/studio/sitegu/${route}`)
    if (formsResponse) { const response = await formsResponse; if (response.status() >= 400) networkErrors.push(`${response.status()} ${response.url()}`) }
    const main = page.locator('main').first(); await expect(main).toBeVisible(); await expect(main.locator('h1').first()).toBeVisible()
    const buttons = main.locator('button:visible')
    await expect(buttons.first()).toBeVisible()
    const contrast = await buttons.evaluateAll(items => items.filter(button => button.textContent?.trim()).map(button => {
      const rgb = (value: string) => value.match(/[\d.]+/g)?.slice(0, 3).map(Number) ?? [0, 0, 0]
      const lum = (value: string) => rgb(value).map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4 }).reduce((sum, v, i) => sum + v * [0.2126, 0.7152, 0.0722][i], 0)
      const style = getComputedStyle(button.querySelector('span') ?? button), layers = [button, button.parentElement, button.parentElement?.parentElement, button.parentElement?.parentElement?.parentElement]
      const bg = layers.map(layer => layer && getComputedStyle(layer).backgroundColor).find(value => value && !value.endsWith(', 0)')) ?? 'rgb(255,255,255)'
      const a = lum(style.color), b = lum(bg); return { text: button.textContent?.trim(), color: style.color, background: bg, ratio: (Math.max(a, b) + .05) / (Math.min(a, b) + .05) }
    }))
    expect(contrast.some(item => item.ratio >= 4.5), `${route}: ${JSON.stringify(contrast)}`).toBe(true)
    if (route === 'forms') { const uid = `qa-${Date.now()}`; await main.getByLabel('Nom').fill('QA formulaire'); await main.getByLabel('Identifiant UID').fill(uid); await main.getByRole('button', { name: 'Nouveau formulaire' }).click(); await expect(main.getByText(new RegExp(uid))).toBeVisible() }
  }
  await page.keyboard.press('Control+k')
  const search = page.getByRole('dialog', { name: 'Search Studio features' }); await expect(search).toBeVisible()
  await search.getByLabel('Search Studio features').fill('Forms')
  await search.getByRole('button', { name: 'Close command palette' }).click()
  await expect(search).not.toBeVisible()
  await page.getByRole('button', { name: 'Boîte de réception' }).click()
  await expect(page.getByRole('button', { name: 'Fermer la boîte de réception' })).toBeVisible()
  expect(errors).toEqual([]); expect(networkErrors).toEqual([]); expect(consoleErrors).toEqual([])
})
