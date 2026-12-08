import { test, expect } from '@playwright/test'
import { apiFetch } from '../helpers'

test('preset expansion, published llms and Studio preset buttons work', async ({ page }) => {
  const response = await apiFetch('/api/v1/ai/site-presets/compile', { method: 'POST', body: JSON.stringify({ preset: 'blog', slug: `check-${Date.now().toString(36)}`, dryRun: true }) })
  expect(response.status()).toBe(200)
  const compiled = await response.json() as any
  expect(compiled.request.blueprint.entityTypes[0].uid).toBe('article')
  const sites = await apiFetch('/api/v1/admin/sites') as any
  const published = (await sites.json()).items.find((site: any) => site.status === 'published')
  expect(published).toBeTruthy()
  const llms = await apiFetch(`/api/v1/render/${published.slug}/llms.txt`)
  expect(llms.status()).toBe(200)
  const manifest = await apiFetch(`/api/v1/render/${published.slug}/ai-manifest.json`)
  expect(manifest.status()).toBe(200)
  const pageErrors: string[] = [], apiErrors: string[] = []
  page.on('pageerror', error => pageErrors.push(error.message))
  page.on('response', response => { if (response.url().includes('/api/') && response.status() >= 400) apiErrors.push(`${response.status()} ${response.url()}`) })
  const email = process.env.NEON_TESTER_ADMIN_EMAIL, password = process.env.NEON_TESTER_ADMIN_PASSWORD
  expect(email).toBeTruthy(); expect(password).toBeTruthy()
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(email!)
  await page.getByPlaceholder('••••••••').fill(password!)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
  await page.goto('/studio/sitegu/ai')
  await expect(page.getByRole('button', { name: 'Prévisualiser' })).toBeVisible()
  await page.getByRole('button', { name: 'Prévisualiser' }).click()
  await expect(page.getByText('Aperçu du site prêt.')).toBeVisible()
  expect(pageErrors).toEqual([])
  expect(apiErrors).toEqual([])
})
