import { expect, type Page } from '@playwright/test'

const site = 'social-community-1'

export async function createAndPublishTextPost(page: Page, input: { title: string; slug: string; author: string }) {
  await page.goto(`/studio/${site}/content/post`)
  await expect(page.getByRole('button', { name: /Nouvelle fiche/ })).toBeVisible()
  await page.getByRole('button', { name: /Nouvelle fiche/ }).click()
  await page.getByLabel('Title').fill(input.title)
  await page.getByLabel('Body').fill(`Post de test des interactions · ${input.slug}`)
  await page.getByLabel('Author').fill(input.author)
  await page.getByLabel('Post slug').fill(input.slug)
  const created = page.waitForResponse(response => response.url().endsWith(`/api/v1/cms/${site}/post`) && response.request().method() === 'POST')
  const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  const response = await created
  expect(response.status()).toBe(201)
  const document = await response.json() as { id: string }
  expect(document.id).toBeTruthy()
  await refreshed
  await page.getByLabel('Rechercher des fiches').fill(input.slug)
  const row = page.getByTestId('entry-row').filter({ hasText: input.slug })
  await expect(row).toBeVisible()
  await page.getByRole('checkbox', { name: `Sélectionner ${input.slug}` }).click()
  const published = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/publish`) && response.request().method() === 'POST')
  const publishRefresh = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Publier (1)', exact: true }).click()
  expect((await published).status()).toBe(200)
  await publishRefresh
  return document.id
}

export async function registerVisitor(page: Page, input: { email: string; username: string; password: string }): Promise<string> {
  await page.goto(`/s/${site}/compte`)
  await page.getByRole('button', { name: 'Créer un compte visiteur' }).click()
  await page.getByLabel('Email').fill(input.email)
  await page.getByLabel("Nom d'utilisateur").fill(input.username)
  await page.getByLabel('Mot de passe').fill(input.password)
  const registered = page.waitForResponse(response => response.url().includes(`/api/v1/public/${site}/auth/register`) && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  const response = await registered
  expect(response.status()).toBe(201)
  const result = await response.json() as { user: { id: string } }
  return result.user.id
}

export async function logoutVisitor(page: Page) {
  await page.getByRole('button', { name: 'Se déconnecter' }).click()
  await expect(page.getByRole('button', { name: 'Créer un compte visiteur' })).toBeVisible()
}

export async function deleteVisitor(page: Page, id: string, email: string) {
  await page.goto(`/studio/${site}/end-users`)
  const row = page.getByTestId(`end-user-row-${id}`)
  await expect(row).toContainText(email)
  const deleted = page.waitForResponse(response => response.url().includes(`/api/v1/admin/sites/${site}/end-users/${id}`) && response.request().method() === 'DELETE')
  await row.getByRole('button', { name: `Supprimer ${email}` }).click()
  expect((await deleted).status()).toBe(200)
  await expect(row).toHaveCount(0)
}
