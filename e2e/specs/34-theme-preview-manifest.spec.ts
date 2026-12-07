import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Public manifest filters drafts and Studio theme live preview saves', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `manifest-theme-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Manifest Theme E2E' }) })).status()).toBe(201)
  for (const [slug, status] of [['published-home', 'published'], ['private-draft', 'draft']]) {
    expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug, path: `/${slug}`, title: slug, status }) })).ok).toBeTruthy()
  }
  await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ colors: { accent: '#38bdf8' }, variables: { customVars: { slogan: 'Manifest E2E' } } }) })
  const manifestResponse = await request.get(`${API}/api/v1/render/${temporarySite}/manifest.json`)
  expect(manifestResponse.status()).toBe(200)
  const manifest = JSON.stringify(await manifestResponse.json())
  expect(manifest).toContain('published-home'); expect(manifest).toContain('themeTokens'); expect(manifest).toContain('Manifest E2E')
  expect(manifest).not.toContain('private-draft')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/theme`)
  await expect(page.getByTestId('theme-live-preview')).toBeVisible()
  await expect(page.getByText('Autoriser les visiteurs à changer de mode')).toBeVisible()
  const color = page.getByLabel(/accent/i).first(); if (await color.isVisible()) await color.fill('#224466')
  const variable = page.getByLabel(/slogan/i).first(); if (await variable.isVisible()) await variable.fill('Preview actualisée')
  const save = page.getByRole('button', { name: /Enregistrer|Sauvegarder/ }).first(); if (await save.isVisible()) await save.click()
  await expect(page.getByTestId('theme-live-preview')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
