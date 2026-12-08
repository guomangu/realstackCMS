import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Craft entry conditions, bulk actions, live preview, sharing, and notifications', async ({ page }) => {
  const slug = `craft-live-bulk-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Live Bulk E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Titre', fieldType: 'string' }] }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/cms/${slug}/article`, { method: 'POST', body: JSON.stringify({ data: { title: 'Preview title' }, slug: 'preview-title', status: 'draft' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/content/article`)
    await expect(page.getByTestId('condition-builder')).toBeVisible()
    await page.getByLabel('Sélectionner preview-title').check()
    await expect(page.getByTestId('footer-action-bar')).toBeVisible()
    await page.getByRole('button', { name: 'Ouvrir preview-title' }).click()
    await page.getByText('Activer le split-screen').click()
    await expect(page.getByText(/Preview title/).first()).toBeVisible()
    for (const viewport of ['Tablette', 'Mobile', 'Desktop']) await page.getByText(viewport, { exact: true }).click()
    await expect(page.getByText('Enregistrer et continuer')).toBeVisible()
    await page.getByText('Partager le lien').click()
    await expect(page.getByText(/share|preview/i).last()).toBeVisible()
    await page.getByRole('button', { name: 'Boîte de réception' }).click()
    await expect(page.getByText('Boîte de réception')).toBeVisible()
    await page.getByText('Tout marquer comme lu').click()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
