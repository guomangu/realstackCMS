import { test, expect } from '@playwright/test'
import { registerFirstUser, seedDemo } from '../helpers'

test.beforeAll(async () => {
  await registerFirstUser()
  await seedDemo()
})

test('parcours 5 — login Studio via l’UI puis arrivée sur le Studio', async ({ page }) => {
  page.on('pageerror', (err) => console.log('[pageerror]', err.message.slice(0, 300)))
  page.on('console', (msg) => console.log(`[console:${msg.type()}]`, msg.text().slice(0, 200)))
  await page.goto('/login')
  const input = page.getByPlaceholder('vous@exemple.com')
  try {
    await expect(input).toBeVisible({ timeout: 20_000 })
  } catch (e) {
    console.log('[debug] url:', page.url())
    console.log('[debug] body:', (await page.locator('body').innerText().catch(() => '<none>')).slice(0, 300))
    console.log('[debug] inputs:', await page.locator('input').count())
    throw e
  }
  await input.fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/, { timeout: 20_000 })
})
