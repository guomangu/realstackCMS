import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'
const site = 'social-community-1'
export async function loginAdmin(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
}
export async function removeStaleTestPosts(page: Page) {
  await page.goto(`/studio/${site}/content/post`)
  await page.getByLabel('Rechercher des fiches').fill('qa-photo-')
  const rows = page.getByRole('checkbox', { name: /^Sélectionner qa-photo-/ })
  const openedRows = page.getByRole('button', { name: /^Ouvrir qa-photo-/ })
  const count = await rows.count()
  for (let index = 0; index < count; index += 1) await rows.nth(index).click()
  if (count) {
    await page.getByRole('button', { name: `Supprimer (${count})` }).click()
    await expect(openedRows).toHaveCount(0)
  }
}
export async function uploadPhoto(page: Page, filename: string) {
  await page.goto(`/studio/${site}/media`)
  const uploaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/media`) && response.request().method() === 'POST')
  await page.locator('input[type="file"][aria-label="Fichiers à importer"]').setInputFiles({
    name: filename,
    mimeType: 'image/png',
    buffer: await readFile(resolve(process.cwd(), 'frontend/assets/images/expo-logo.png')),
  })
  const response = await uploaded
  expect(response.status()).toBe(201)
  const asset = await response.json() as { id: string; filename: string }
  expect(asset.filename).toBe(filename)
  await expect(page.getByText(filename, { exact: true })).toHaveCount(1)
  return asset.id
}
export async function ensurePostMediaField(page: Page) {
  await page.goto(`/studio/${site}/content/post`)
  await page.getByRole('button', { name: /Nouvelle fiche/ }).click()
  if (!(await page.getByRole('button', { name: 'Choisir un média' }).count())) {
    await page.goto(`/studio/${site}/entities`)
    await page.getByRole('button', { name: /Ajouter un champ/ }).last().click()
    await page.getByRole('textbox', { name: 'Identifiant' }).first().fill('media')
    await page.getByRole('textbox', { name: 'Libellé' }).fill('Photo')
    await page.getByRole('button', { name: 'Relations & Blocs' }).click()
    await page.getByRole('button', { name: 'media', exact: true }).click()
    await page.getByRole('button', { name: 'Enregistrer le champ' }).click()
    await expect(page.getByText('Image ou fichier', { exact: true })).toBeVisible()
    await page.goto(`/studio/${site}/content/post`)
    await page.getByRole('button', { name: /Nouvelle fiche/ }).click()
  }
  await expect(page.getByRole('button', { name: 'Choisir un média' }).first()).toBeVisible()
}
export async function createAndPublishPost(page: Page, post: { title: string; slug: string; author: string; mediaName: string }) {
  await page.getByLabel('Title').fill(post.title)
  await page.getByLabel('Body').fill(`Photo publiée depuis Studio · ${post.slug}`)
  await page.getByLabel('Author').fill(post.author)
  await page.getByRole('button', { name: 'Choisir un média' }).first().click()
  await expect(page.getByRole('button', { name: post.mediaName, exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: post.mediaName, exact: true }).click()
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  await page.getByLabel('Rechercher des fiches').fill(post.slug)
  await page.getByRole('checkbox', { name: `Sélectionner ${post.slug}` }).click()
  await page.getByRole('button', { name: 'Publier (1)' }).click()
  await expect(page.getByText('Publié', { exact: true })).toBeVisible()
}
export async function deletePost(page: Page, slug: string) {
  await page.goto(`/studio/${site}/content/post`)
  await page.getByLabel('Rechercher des fiches').fill(slug)
  const row = page.getByRole('checkbox', { name: `Sélectionner ${slug}` })
  if (await row.count()) {
    await row.click()
    await page.getByRole('button', { name: 'Supprimer (1)' }).click()
    await expect(page.getByRole('button', { name: `Ouvrir ${slug}` })).toHaveCount(0)
  }
}
export async function deleteUploadedPhoto(page: Page, filename: string) {
  if (page.isClosed()) return
  await page.goto(`/studio/${site}/media`)
  await page.getByLabel('Rechercher des médias').fill(filename)
  const asset = page.getByText(filename, { exact: true })
  const count = await asset.count()
  if (count === 0) return
  if (count !== 1) throw new Error(`Found ${count} assets named ${filename}; refusing to remove ambiguous media.`)
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  await expect(asset).toHaveCount(0)
}
