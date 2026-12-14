import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupCraftSite } from '../helpers-craft-fixture'

test('Craft entry conditions, bulk actions, live preview, sharing, and notifications', async ({ page }) => {
  const slug = `craft-live-bulk-${Date.now().toString(36)}`
  await registerFirstUser()
  await loginFirstE2EUser(page)
  let siteCreated = false
  try {
    const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Live Bulk E2E' }) })
    expect(created.status()).toBe(201); siteCreated = true
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Titre', fieldType: 'string' }] }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/cms/${slug}/article`, { method: 'POST', body: JSON.stringify({ data: { title: 'Preview title' }, slug: 'preview-title', status: 'draft' }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/content/article`)
    await expect(page.getByTestId('condition-builder')).toBeVisible()
    const selectArticle = page.getByLabel('Sélectionner preview-title')
    await selectArticle.click()
    await expect(selectArticle).toHaveAttribute('aria-checked', 'true')
    await expect(page.getByTestId('footer-action-bar')).toBeVisible()
    await page.getByRole('button', { name: 'Ouvrir preview-title' }).click()
    await page.getByText('Activer le split-screen').click()
    await expect(page.getByText(/Preview title/).first()).toBeVisible()
    for (const viewport of ['Tablette', 'Mobile', 'Desktop']) await page.getByText(viewport, { exact: true }).click()
    await expect(page.getByText('Enregistrer et continuer')).toBeVisible()
    await page.getByText('Partager le lien').click()
    await expect(page.getByText(/share|preview/i).last()).toBeVisible()
    await page.getByRole('button', { name: 'Boîte de réception' }).click()
    const inbox = page.getByRole('dialog')
    await expect(inbox.getByText('Boîte de réception', { exact: true })).toBeVisible()
    await expect(inbox.getByText('Aucune notification pour le moment.', { exact: true })).toBeVisible()
    const markRead = inbox.getByRole('button', { name: 'Tout marquer comme lu' })
    await expect(markRead).toBeVisible()
    await markRead.click()
    await expect(inbox.getByText('Aucune notification pour le moment.', { exact: true })).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { if (siteCreated) await cleanupCraftSite(slug) }
})
