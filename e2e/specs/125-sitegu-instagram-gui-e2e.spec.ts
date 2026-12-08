import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('siteGu GUI navigates Studio content areas and renders its public site', async ({ page }) => {
  await registerFirstUser()
  const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: 'sitegu', name: 'siteGu', defaultLocale: 'fr', locales: ['fr'] }) })
  expect([201, 409]).toContain(site.status())
  try {
    expect((await apiFetch('/api/v1/admin/sites/sitegu/recipes/social-community/apply', { method: 'POST', body: '{}' })).ok).toBeTruthy()
    await apiFetch('/api/v1/admin/sites/sitegu/pages', { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'siteGu', status: 'published', locale: 'fr', tree: [] }) })
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    page.on('response', response => { if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`) })
    await page.goto('/login')
    await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
    await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
    await page.getByRole('button', { name: 'Se connecter' }).click()
    await expect(page).toHaveURL(/\/studio/)
    await page.goto('/studio/sitegu/canvas'); await expect(page.getByText('Réseau Social')).toBeVisible()
    for (const route of ['/entities', '/taxonomies', '/media', '/content/post', '/pages']) {
      await page.goto(`/studio/sitegu${route}`)
      await expect(page.locator('main').first()).toBeVisible()
      await expect(page.locator('h1').first()).toBeVisible()
    }
    await page.goto('/studio/sitegu/content/post')
    await page.getByRole('button', { name: /new entry|nouvelle entr[ée]e/i }).click()
    await page.getByLabel(/title|titre/i).fill('Une belle journée à Paris')
    await page.getByLabel(/body|contenu/i).fill('Notre premier post photo dans le fil siteGu.')
    await page.getByRole('button', { name: /publish|publier/i }).click()
    await page.goto('/s/sitegu/')
    await expect(page.getByText('Une belle journée à Paris')).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally {
    await apiFetch('/api/v1/admin/sites/sitegu', { method: 'DELETE' })
  }
})
