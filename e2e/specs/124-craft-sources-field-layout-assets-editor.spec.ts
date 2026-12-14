import { test, expect } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupCraftSite, createCraftDocument, createCraftEntity } from '../helpers-craft-fixture'

test('Craft Sources, field layout, asset editor, and dark mode render cleanly', async ({ page, request }) => {
  const slug = `craft-sources-${Date.now().toString(36)}`
  await registerFirstUser()
  await loginFirstE2EUser(page)
  let siteCreated = false
  try {
    const created = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Craft Sources E2E' }) })
    expect(created.status()).toBe(201); siteCreated = true
    await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [{ name: 'title', label: 'Titre', fieldType: 'string' }])
    const entrySlug = 'p59-source-entry'
    await createCraftDocument(slug, 'article', entrySlug, { title: 'P59 source entry' })
    const image = readFileSync(resolve(process.cwd(), 'frontend/assets/images/favicon.png'))
    const upload = await request.post(`${API}/api/v1/cms/${slug}/media`, { headers: { authorization: `Bearer ${TOKEN}` }, multipart: { alt: 'P59 editor fixture', file: { name: 'p59-editor.png', mimeType: 'image/png', buffer: image } } })
    expect(upload.status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entries`)
    await expect(page.getByText('Choisissez une source pour parcourir et gérer ses entrées.', { exact: true })).toBeVisible()
    const articleSource = page.getByRole('main').getByText('Articles', { exact: true })
    await expect(articleSource).toBeVisible()
    await articleSource.click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/content/article$`))
    await page.getByRole('button', { name: 'Structure', exact: true }).click()
    await expect(page.getByText(entrySlug, { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Descendre' })).toBeVisible()
    await page.getByRole('button', { name: 'Tableau', exact: true }).click()
    const selectEntry = page.getByRole('checkbox', { name: `Sélectionner ${entrySlug}` })
    await selectEntry.click()
    await expect(selectEntry).toHaveAttribute('aria-checked', 'true')
    await page.getByRole('button', { name: 'Bulk Inline Editing', exact: true }).click()
    await expect(page.getByLabel(`Titre ${entrySlug}`)).toHaveValue('P59 source entry')
    await expect(page.getByLabel(`Slug ${entrySlug}`)).toHaveValue(entrySlug)
    await page.goto(`/studio/${slug}/entities`)
    const layout = page.getByTestId('field-layout-designer')
    await expect(layout).toBeVisible()
    await expect(layout.getByText('Disposition des champs', { exact: true })).toBeVisible()
    for (const tab of ['Contenu', 'SEO & Partage', 'Relations & API']) await expect(layout.getByRole('tab', { name: tab, exact: true })).toBeVisible()
    await page.goto(`/studio/${slug}/media`)
    const mediaName = page.getByText('p59-editor.png', { exact: true })
    await expect(mediaName).toBeVisible()
    const mediaCard = mediaName.locator('xpath=..')
    await mediaCard.getByRole('button', { name: 'Détails', exact: true }).click()
    await expect(page.getByText('Détails du média', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Éditer l’image', exact: true }).click()
    await expect(page.getByText('Éditeur d’image', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Texte alternatif', { exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: /Original/ })).toBeVisible()
    await expect(page.getByRole('img', { name: 'P59 editor fixture' })).toBeVisible()
    await page.getByText('Annuler', { exact: true }).click()
    await expect(page.getByText('Éditeur d’image', { exact: true })).toHaveCount(0)
    await expect(page.getByText('Détails du média', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Fermer', exact: true }).click()
    await expect(page.getByText('Détails du média', { exact: true })).toHaveCount(0)
    const pageHeading = page.getByRole('main').getByRole('heading').first()
    const headingColor = await pageHeading.evaluate(element => getComputedStyle(element).color)
    await page.getByRole('button', { name: 'User menu' }).click()
    await page.getByRole('menuitem', { name: 'Dark', exact: true }).click()
    await expect.poll(() => pageHeading.evaluate(element => getComputedStyle(element).color)).not.toBe(headingColor)
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { if (siteCreated) await cleanupCraftSite(slug) }
})
