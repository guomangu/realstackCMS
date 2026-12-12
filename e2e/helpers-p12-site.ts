import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'

const photoPath = resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png')

export async function createP12Site(page: Page, name: string, slug: string, onCreated?: () => void) {
  await page.goto('/studio')
  await expect(page.getByRole('heading', { name: 'Studio' })).toBeVisible()
  const createToggle = page.locator('[data-agent-action="toggle-create-site"]')
  await expect(createToggle).toBeVisible()
  await expect(createToggle).toBeEnabled()
  await createToggle.scrollIntoViewIfNeeded()
  await createToggle.click()
  await expect(page.getByText('Nouveau site (2 champs)', { exact: true })).toBeVisible()
  await page.getByPlaceholder('Nom du site').fill(name)
  await page.getByPlaceholder(/slug/).fill(slug)
  const created = page.waitForResponse(r => r.url().endsWith('/api/v1/admin/sites') && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  expect((await created).status()).toBe(201)
  onCreated?.()
  await expect(page).toHaveURL(new RegExp(`/studio/${slug}(?:$|/)`))
}

export async function applyP12SocialRecipe(page: Page, site: string) {
  await page.goto(`/studio/${site}/canvas`)
  await page.getByRole('button', { name: 'Recette : Réseau Social' }).click()
  await expect(page.getByText('Recette appliquée.', { exact: true })).toBeVisible()
}

export async function uploadP12Photo(page: Page, site: string, filename: string) {
  await page.goto(`/studio/${site}/media`)
  const uploaded = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/media`) && r.request().method() === 'POST')
  await page.locator('input[type="file"][aria-label="Fichiers à importer"]').setInputFiles({
    name: filename, mimeType: 'image/png', buffer: await readFile(photoPath),
  })
  expect((await uploaded).status()).toBe(201)
  await expect(page.getByText(filename, { exact: true })).toBeVisible()
}

export async function createAndPublishP12Post(page: Page, site: string, input: { title: string; slug: string; author: string; filename: string }) {
  const loaded = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/post?`) && r.request().method() === 'GET')
  await page.goto(`/studio/${site}/content/post`)
  await loaded
  await page.getByRole('button', { name: /Nouvelle fiche/ }).click()
  await page.getByLabel('Title').fill(input.title)
  await page.getByLabel('Body').fill(`Photo publiée depuis Studio · ${input.slug}`)
  await page.getByLabel('Author').fill(input.author)
  await page.getByRole('button', { name: 'Choisir un média' }).first().click()
  await page.getByRole('button', { name: input.filename, exact: true }).click()
  const created = page.waitForResponse(r => r.url().endsWith(`/api/v1/cms/${site}/post`) && r.request().method() === 'POST')
  const refreshed = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/post?`) && r.request().method() === 'GET')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  expect((await created).status()).toBe(201)
  await refreshed
  await page.getByLabel('Rechercher des fiches').fill(input.slug)
  const row = page.getByTestId('entry-row').filter({ hasText: input.slug })
  await expect(row).toBeVisible()
  await page.getByRole('checkbox', { name: `Sélectionner ${input.slug}` }).click()
  const published = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/post/bulk/publish`) && r.request().method() === 'POST')
  const publishedList = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/post?`) && r.request().method() === 'GET')
  await page.getByRole('button', { name: 'Publier (1)', exact: true }).click()
  expect((await published).status()).toBe(200)
  await publishedList
}
