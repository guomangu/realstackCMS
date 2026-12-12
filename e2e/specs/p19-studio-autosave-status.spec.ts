import { expect, test } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { loginAdmin } from '../helpers-p10-photo'
import { createP12Site } from '../helpers-p12-site'

test('Studio reports autosave network failure and keeps manual save available', async ({ page }) => {
  const slug = `autosave-${Date.now().toString(36)}`
  const email = process.env.P10_ADMIN_EMAIL, password = process.env.P10_ADMIN_PASSWORD
  expect(email, 'P10_ADMIN_EMAIL is required for the local Studio E2E').toBeTruthy()
  expect(password, 'P10_ADMIN_PASSWORD is required for the local Studio E2E').toBeTruthy()
  await loginAdmin(page, email!, password!)
  const errors = trackPageErrors(page)
  const apiOrigin = new URL(page.url()).origin.replace(/:\d+$/, ':3000')
  let siteCreated = false
  try {
    await createP12Site(page, 'Autosave status E2E', slug, () => { siteCreated = true })
    expect((await page.request.post(`${apiOrigin}/api/v1/admin/sites/${slug}/entity-types`, { data: { uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Titre', fieldType: 'string' }] } })).status()).toBe(201)
    expect((await page.request.post(`${apiOrigin}/api/v1/cms/${slug}/article`, { data: { data: { title: 'Initial' }, slug: 'autosave-entry', status: 'draft' } })).status()).toBe(201)
    const entitiesLoaded = page.waitForResponse(response => response.url().includes(`/api/v1/admin/sites/${slug}/entity-types`) && response.request().method() === 'GET', { timeout: 10_000 })
    await page.getByRole('link', { name: 'Entrées' }).click(); await entitiesLoaded
    const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${slug}/article?`) && response.request().method() === 'GET', { timeout: 10_000 })
    await page.getByRole('link', { name: 'Gérer les fiches ›', exact: true }).click(); await loaded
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
    const response = await saved
    expect(response.status()).toBe(200)
    expect((await response.json()).data.title).toBe('Private edit')
    await expect(page.getByRole('button', { name: 'Enregistrer brouillon' })).toHaveCount(0)
    expect(errors).toEqual([])
  } finally {
    if (siteCreated) expect((await page.request.delete(`${apiOrigin}/api/v1/admin/sites/${slug}`)).status()).toBe(200)
  }
})
