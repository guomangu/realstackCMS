import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { expect, type Page } from '@playwright/test'

const photoPath = resolve(process.cwd(), 'frontend/assets/images/expo-logo.png')

export async function createP12Site(page: Page, name: string, slug: string, onCreated?: () => void) {
  await page.goto('/studio')
  await page.getByRole('button', { name: '+ Nouveau site' }).click()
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

export async function registerP12Visitor(page: Page, site: string, input: { email: string; username: string; password: string }) {
  await page.goto(`/s/${site}/compte`)
  await expect(page.getByTestId('visitor-portal-hydrated')).toBeAttached({ timeout: 15_000 })
  await page.getByRole('button', { name: /Créer un compte visiteur/ }).first().click()
  await page.getByLabel('Email').fill(input.email)
  await page.getByLabel("Nom d'utilisateur").fill(input.username)
  await page.getByLabel('Mot de passe').fill(input.password)
  const registered = page.waitForResponse(r => r.url().includes(`/api/v1/public/${site}/auth/register`) && r.request().method() === 'POST')
  await page.getByRole('button', { name: 'Créer mon compte', exact: true }).click()
  expect((await registered).status()).toBe(201)
  await expect(page.getByText(`Connecté : ${input.email}`)).toBeVisible()
}

export async function logoutP12Visitor(page: Page) {
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('button', { name: 'Créer un compte visiteur' })).toBeVisible()
}

export async function deleteP12Visitor(page: Page, site: string, email: string) {
  const loaded = page.waitForResponse(r => r.url().endsWith(`/api/v1/admin/sites/${site}/end-users`) && r.request().method() === 'GET')
  await page.goto(`/studio/${site}/end-users`)
  await loaded
  if (!(await page.getByText(email, { exact: true }).count())) return
  const deleted = page.waitForResponse(r => r.url().includes(`/api/v1/admin/sites/${site}/end-users/`) && r.request().method() === 'DELETE')
  await page.getByRole('button', { name: `Supprimer ${email}` }).click()
  expect((await deleted).status()).toBe(200)
  await expect(page.getByText(email, { exact: true })).toHaveCount(0)
}

export async function deleteP12Document(page: Page, site: string, entity: string, slug: string) {
  const loaded = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/${entity}?`) && r.request().method() === 'GET')
  await page.goto(`/studio/${site}/content/${entity}`)
  await loaded
  await page.getByLabel('Rechercher des fiches').fill(slug)
  const row = page.getByTestId('entry-row').filter({ hasText: slug })
  if (!(await row.count())) return
  await page.getByRole('checkbox', { name: `Sélectionner ${slug}` }).click()
  const deleted = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/${entity}/bulk/delete`) && r.request().method() === 'POST')
  const refreshed = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/${entity}?`) && r.request().method() === 'GET')
  await page.getByRole('button', { name: 'Supprimer (1)', exact: true }).click()
  expect((await deleted).status()).toBe(200)
  await refreshed
  await expect(row).toHaveCount(0)
}

export async function deleteP12SeedContent(page: Page, site: string) {
  for (const [entity, slug] of [['comment', 'merci-camille'], ['comment', 'bonne-idee'], ['post', 'bienvenue'], ['post', 'nouvelles-quartier'], ['post', 'mieux-entraider']]) {
    await deleteP12Document(page, site, entity, slug)
  }
}

export async function deleteP12Photo(page: Page, site: string, filename: string) {
  const loaded = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/media?`) && r.request().method() === 'GET')
  await page.goto(`/studio/${site}/media`)
  await loaded
  await page.getByLabel('Rechercher des médias').fill(filename)
  const asset = page.getByText(filename, { exact: true })
  const count = await asset.count()
  if (!count) return
  if (count !== 1) throw new Error(`Refusing to delete ambiguous P12 media ${filename}.`)
  const deleted = page.waitForResponse(r => r.url().includes(`/api/v1/cms/${site}/media/`) && r.request().method() === 'DELETE')
  await page.getByRole('button', { name: 'Supprimer', exact: true }).click()
  expect((await deleted).status()).toBe(200)
  await expect(asset).toHaveCount(0)
}

export async function deleteP12Site(page: Page, site: string) {
  const loaded = page.waitForResponse(r => r.url().endsWith('/api/v1/admin/sites') && r.request().method() === 'GET')
  await page.goto('/studio')
  await loaded
  const button = page.locator(`[data-agent-action="delete-site"][data-agent-context="${site}"]`)
  if (!(await button.count())) return
  page.once('dialog', dialog => dialog.accept())
  const deleted = page.waitForResponse(r => r.url().endsWith(`/api/v1/admin/sites/${site}`) && r.request().method() === 'DELETE')
  await button.click()
  expect((await deleted).status()).toBe(200)
  await expect(button).toHaveCount(0)
}
