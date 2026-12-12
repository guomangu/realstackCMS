import { expect, type Page } from '@playwright/test'

const site = 'social-community-1'

export async function createAndPublishTextPost(page: Page, input: { title: string; slug: string; author: string }, onCreated?: (id: string) => void) {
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
  onCreated?.(document.id)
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

export async function deleteCreatedSocialPost(page: Page, postId: string, slug: string) {
  if (!postId.trim() || !slug.trim()) return
  const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.goto(`/studio/${site}/content/post`)
  await loaded
  const filtered = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByLabel('Rechercher des fiches').fill(slug)
  await filtered
  const row = page.getByTestId('entry-row').filter({ hasText: slug })
  await expect(row).toHaveCount(1, { timeout: 10_000 })
  const selected = page.getByRole('checkbox', { name: `Sélectionner ${slug}`, exact: true })
  await expect(selected).toBeVisible()
  await selected.click()
  const deleted = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/delete`) && response.request().method() === 'POST')
  const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Supprimer (1)', exact: true }).click()
  expect((await deleted).status()).toBe(200)
  await refreshed
  await page.getByLabel('Rechercher des fiches').fill(slug)
  await expect(row).toHaveCount(0)
}

async function clickRegisterTabAfterHydration(page: Page) {
  const deadline = Date.now() + 15_000
  let lastError: unknown
  while (Date.now() < deadline) {
    const remaining = () => Math.max(1, Math.min(2_500, deadline - Date.now()))
    const button = page.getByRole('button', { name: /Créer un compte visiteur/ }).first()
    try {
      await expect(button).toBeVisible({ timeout: remaining() })
      await button.click({ timeout: remaining() })
      await expect(page.getByRole('button', { name: 'Créer mon compte', exact: true })).toBeVisible({ timeout: remaining() })
      return
    } catch (error) {
      lastError = error
      if (page.isClosed() || Date.now() >= deadline) break
      await page.waitForTimeout(100)
    }
  }
  const detail = lastError instanceof Error ? lastError.message : String(lastError ?? 'timeout')
  throw new Error(`Impossible d’ouvrir le formulaire visiteur après hydratation : ${detail}`)
}

export async function registerVisitor(page: Page, input: { email: string; username: string; password: string }, onCreated?: (id: string) => void): Promise<string> {
  await page.goto(`/s/${site}/compte`)
  await expect(page.getByTestId('visitor-portal-hydrated')).toBeAttached({ timeout: 15_000 })
  await clickRegisterTabAfterHydration(page)
  await page.getByLabel('Email').fill(input.email)
  await page.getByLabel("Nom d'utilisateur").fill(input.username)
  await page.getByLabel('Mot de passe').fill(input.password)
  const registered = page.waitForResponse(response => response.url().includes(`/api/v1/public/${site}/auth/register`) && response.request().method() === 'POST')
  await page.getByRole('button', { name: 'Créer mon compte' }).click()
  const response = await registered
  expect(response.status()).toBe(201)
  const result = await response.json() as { user: { id: string } }
  expect(result.user.id).toBeTruthy()
  onCreated?.(result.user.id)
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
