import { expect, test } from '@playwright/test'

test('admin opens post entries from Studio', async ({ page }) => {
  const email = process.env.P10_ADMIN_EMAIL
  const password = process.env.P10_ADMIN_PASSWORD
  test.skip(!email || !password, 'Set P10_ADMIN_EMAIL and P10_ADMIN_PASSWORD for the local test admin.')

  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(email!)
  await page.getByPlaceholder('••••••••').fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)

  await page.goto('/studio/social-community-1/entities')
  await expect(page.getByRole('heading', { name: /Types de fiches/ })).toBeVisible()
  await page.getByRole('link', { name: 'Gérer les fiches ›' }).last().click()

  await expect(page).toHaveURL('/studio/social-community-1/content/post')
  await expect(page.getByRole('button', { name: /Nouvelle fiche/ })).toBeVisible()
})
