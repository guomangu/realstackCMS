import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'
import { loginAdmin } from './helpers-p10-photo'

const photoPath = resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png')

export async function ensureP12AdminSession(page: Page, email: string, password: string) {
  const waitForSession = () => page.waitForResponse(response => response.url().endsWith('/api/v1/auth/session') && response.request().method() === 'GET')
  const initialSession = waitForSession()
  await page.goto('/studio')
  const initial = await initialSession
  expect(initial.status()).toBe(200)
  const studio = page.getByRole('heading', { name: 'Studio', exact: true })
  if (!(await initial.json() as { authenticated: boolean }).authenticated) {
    await expect(page).toHaveURL(/\/login$/)
    const authenticatedSession = waitForSession()
    await loginAdmin(page, email, password)
    const response = await authenticatedSession
    expect(response.status()).toBe(200)
    expect((await response.json() as { authenticated: boolean }).authenticated).toBe(true)
  }
  await expect(studio).toBeVisible()
}

export function withP12CleanupTimeout<T>(label: string, action: () => Promise<T>, ms: number) {
  let timer: ReturnType<typeof setTimeout> | undefined
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error(`P12 cleanup timed out: ${label} (${ms} ms)`)), ms)
  })
  return Promise.race([action(), timeout]).finally(() => { if (timer) clearTimeout(timer) })
}

export async function createP12Site(page: Page, name: string, slug: string, onCreated?: () => void) {
  await expect(page.getByRole('heading', { name: 'Studio', exact: true })).toBeVisible()
  const createToggle = page.getByRole('button', { name: '+ Nouveau site', exact: true })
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
