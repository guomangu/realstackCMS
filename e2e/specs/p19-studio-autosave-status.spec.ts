import { expect, test } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { loginAdmin } from '../helpers-p10-photo'

test('Studio reports autosave network failure and keeps manual save available', async ({ page }) => {
  const suffix = Date.now().toString(36), slug = `autosave-${suffix}`
  const email = `autosave-${suffix}@realstack.test`, password = 'E2e-Secret-123'
  await registerFirstUser(email, password)
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Autosave status E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Titre', fieldType: 'string' }] }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/cms/${slug}/article`, { method: 'POST', body: JSON.stringify({ data: { title: 'Initial' }, slug: 'autosave-entry', status: 'draft' }) })).status()).toBe(201)
    const errors = trackPageErrors(page)
    await loginAdmin(page, email, password)
    const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${slug}/article?`) && response.request().method() === 'GET')
    await page.goto(`/studio/${slug}/content/article`); await loaded
    await page.getByRole('button', { name: 'Ouvrir autosave-entry' }).click()
    await page.route('**/api/v1/admin/sites/**/craft/documents/**/draft', async route => {
      if (route.request().method() === 'PUT' && route.request().postDataJSON()?.isAutosave === true) await route.abort('failed')
      else await route.continue()
    })
    await page.getByLabel('Titre').fill('Private edit')
    await expect(page.getByText('Modifications en attente d’autosauvegarde…')).toBeVisible()
    await expect(page.getByRole('alert')).toContainText('Vos modifications ne sont pas enregistrées')
    await expect(page.getByRole('button', { name: 'Enregistrer brouillon' })).toBeEnabled()
    const saved = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${slug}/article/`) && response.request().method() === 'PATCH')
    await page.getByRole('button', { name: 'Enregistrer brouillon' }).click()
    expect((await saved).status()).toBe(200)
    await expect(page.getByText('Brouillon enregistré.')).toBeVisible()
    expect(errors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
