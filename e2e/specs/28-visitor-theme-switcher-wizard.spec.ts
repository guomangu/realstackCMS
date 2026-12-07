import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Public theme switcher persistence and embedded multi-step repeater wizard', async ({ page }) => {
  await registerFirstUser(); temporarySite = `switcher-wizard-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Switcher Wizard E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ allowUserModeSwitch: true }) })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'wizard', name: 'Wizard', isPublished: true, steps: [{ id: 's1', title: 'Identité' }, { id: 's2', title: 'Détails' }], fields: [{ name: 'titre', type: 'text', step: 's1' }, { name: 'lignes', type: 'repeater', maxItems: 2, step: 's2', fields: [{ name: 'label', type: 'text' }] }] }) })).ok).toBeTruthy()
  const home = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'Home', status: 'published', tree: [{ type: 'ui.form_embed', props: { formUid: 'wizard' } }] }) })
  expect(home.ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  await page.goto(`/s/${temporarySite}/`)
  for (const mode of ['Sombre', 'Mi-sombre', 'Clair']) await expect(page.getByRole('button', { name: mode })).toBeVisible()
  const before = await page.evaluate(() => ({ color: getComputedStyle(document.body).backgroundColor, store: JSON.stringify(localStorage) }))
  await page.getByRole('button', { name: 'Clair' }).click()
  await expect.poll(() => page.evaluate(() => JSON.stringify(localStorage))).not.toBe(before.store)
  const after = await page.evaluate(() => getComputedStyle(document.body).backgroundColor); expect(after).not.toBe(before.color)
  await page.reload(); await expect(page.getByRole('button', { name: 'Clair' })).toBeVisible()
  await expect(page.getByText('Étape 1 / 2')).toBeVisible()
  const next = page.getByRole('button', { name: /Suivant|Continuer/ }); await next.click(); await expect(page.getByText('Étape 2 / 2')).toBeVisible()
  const add = page.getByRole('button', { name: /Ajouter une ligne|Ajouter un élément/ })
  await add.click(); await add.click(); await expect(add).toBeDisabled()
  await page.getByRole('button', { name: /Précédent|Retour/ }).click(); await expect(page.getByText('Étape 1 / 2')).toBeVisible()
  expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
