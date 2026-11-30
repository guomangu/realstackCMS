import { test, expect } from '@playwright/test'
import { registerFirstUser, seedDemo } from '../helpers'

test.beforeAll(async () => {
  await registerFirstUser()
  await seedDemo()
})

test('parcours 5 — login Studio via l’UI puis arrivée sur le Studio', async ({ page }) => {
  page.on('console', (msg) => console.log(`[console:${msg.type()}]`, msg.text().slice(0, 300)))
  page.on('pageerror', (err) => console.log('[pageerror]', err.message.slice(0, 500)))
  page.on('requestfailed', (req) => console.log('[requestfailed]', req.url(), req.failure()?.errorText))
  await page.goto('/login')
  await page.waitForLoadState('networkidle')
  const input = page.getByPlaceholder('vous@exemple.com')
  try {
    await expect(input).toBeVisible({ timeout: 20_000 })
  } catch (e) {
    console.log('[debug] body text:', (await page.locator('body').innerText().catch(() => '<none>')).slice(0, 400))
    console.log('[debug] url:', page.url())
    throw e
  }
  await input.fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/, { timeout: 20_000 })
})
