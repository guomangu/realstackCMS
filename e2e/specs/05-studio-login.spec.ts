import { test, expect } from '@playwright/test'
import { registerFirstUser, seedDemo } from '../helpers'

test.beforeAll(async () => {
  await registerFirstUser()
  await seedDemo()
})

test('parcours 5 — login Studio via l’UI puis arrivée sur le Studio', async ({ page }) => {
  page.on('pageerror', (err) => console.log('[pageerror]', err.message.slice(0, 300)))
  await page.goto('/login')
  await expect(page.getByPlaceholder('vous@exemple.com')).toBeVisible({ timeout: 20_000 })
  await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/, { timeout: 20_000 })
})
