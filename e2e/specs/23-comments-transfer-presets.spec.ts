import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `comments-presets-${Date.now().toString(36)}`
test('Social comments transfer bundle and curated theme presets', async ({ page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Comments Presets E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).status()).toBe(200)
  const comment = await apiFetch(`/api/v1/forms/${temporarySite}/ajouter-commentaire/submissions`, { method: 'POST', body: JSON.stringify({ data: { author: 'Lea', body: 'Super post !', postSlug: 'bienvenue' } }) })
  expect(comment.ok).toBeTruthy()
  const bundleResponse = await apiFetch(`/api/v1/admin/sites/${temporarySite}/transfer/export`, { method: 'POST', body: '{}' })
  expect(bundleResponse.status()).toBe(200)
  const bundle = JSON.stringify(await bundleResponse.json())
  expect(bundle).toContain('forms'); expect(bundle).toMatch(/themeTokens|siteVariables/)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/posts/bienvenue`)
  await expect(page.getByText('Commentaires')).toBeVisible(); await expect(page.getByText('Super post !')).toBeVisible(); await expect(page.getByText('Lea')).toBeVisible()
  await expect(page.getByRole('button', { name: /👍 J'aime/ })).toBeVisible(); await expect(page.getByText('Ajouter un commentaire')).toBeVisible()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/theme`)
  await expect(page.getByRole('button', { name: 'Océan Sombre' })).toBeVisible(); await expect(page.getByRole('button', { name: 'Néon Créatif' })).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
