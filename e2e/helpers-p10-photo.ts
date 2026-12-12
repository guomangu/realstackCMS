import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'
const site = 'social-community-1'
async function openPostList(page: Page) {
  const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.goto(`/studio/${site}/content/post`)
  await loaded
  await expect(page.getByTestId('entry-row').first()).toBeVisible()
}
export async function loginAdmin(page: Page, email: string, password: string) {
  await page.goto('/login')
  await page.getByPlaceholder('vous@exemple.com').fill(email)
  await page.getByPlaceholder('••••••••').fill(password)
  await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
}
export async function cleanKnownTestArtifacts(page: Page) {
  for (const suffix of ['mxjsfsb3', 'mxjsgmm4']) {
    const slug = `qa-photo-${suffix}`
    await deletePost(page, slug)
    await deleteUploadedPhoto(page, `${slug}.png`)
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
export async function createAndPublishPost(page: Page, post: { title: string; slug: string; author: string; mediaName: string }) {
  await page.getByLabel('Title').fill(post.title)
  await page.getByLabel('Body').fill(`Photo publiée depuis Studio · ${post.slug}`)
  await page.getByLabel('Author').fill(post.author)
  await page.getByRole('button', { name: 'Choisir un média' }).first().click()
  await expect(page.getByRole('button', { name: post.mediaName, exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: post.mediaName, exact: true }).click()
  const created = page.waitForResponse(response => response.url().endsWith(`/api/v1/cms/${site}/post`) && response.request().method() === 'POST')
  const createdList = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  expect((await created).status()).toBe(201)
  await createdList
  await page.getByLabel('Rechercher des fiches').fill(post.slug)
  const row = page.getByTestId('entry-row').filter({ hasText: post.slug })
  await expect(row).toBeVisible()
  await page.getByRole('checkbox', { name: `Sélectionner ${post.slug}` }).click()
  const published = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/publish`) && response.request().method() === 'POST')
  const publishedList = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Publier (1)', exact: true }).click()
  expect((await published).status()).toBe(200)
  await publishedList
  await expect(row).toBeVisible()
}
export async function deletePost(page: Page, slug: string) {
  await openPostList(page)
  await page.getByLabel('Rechercher des fiches').fill(slug)
  const opened = page.getByRole('button', { name: `Ouvrir ${slug}`, exact: true })
  const row = page.getByRole('checkbox', { name: `Sélectionner ${slug}` })
  if (await row.count()) {
    await row.click()
    const deleted = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/delete`) && response.request().method() === 'POST')
    const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
    await page.getByRole('button', { name: 'Supprimer (1)' }).click()
    expect((await deleted).status()).toBe(200)
    await refreshed
    await expect(opened).toHaveCount(0)
  }
  await expect(opened).toHaveCount(0)
}
export async function deleteUploadedPhoto(page: Page, filename: string) {
  if (page.isClosed()) return
  const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/media?`) && response.request().method() === 'GET')
  await page.goto(`/studio/${site}/media`)
  await loaded
  await page.getByLabel('Rechercher des médias').fill(filename)
  const asset = page.getByText(filename, { exact: true })
  const count = await asset.count()
  if (count === 0) return
  if (count !== 1) throw new Error(`Found ${count} assets named ${filename}; refusing to remove ambiguous media.`)
  const deleted = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/media/`) && response.request().method() === 'DELETE')
  const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/media?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  expect((await deleted).status()).toBe(200)
  await refreshed
  await page.getByLabel('Rechercher des médias').fill(filename)
  await expect(asset).toHaveCount(0)
}
