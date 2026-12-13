import { expect, type Page } from '@playwright/test'

const site = 'social-community-1'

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
  const response = await deleted
  if (response.status() !== 200) {
    throw new Error(`P11 visitor cleanup failed: method=${response.request().method()} url=${response.url()} email=${email} id=${id} status=${response.status()} body=${await response.text()}`)
  }
  await expect(row).toHaveCount(0)
}

export async function deleteCreatedVisitorByEmail(page: Page, email: string, expectedId = '') {
  if (!/^p11-[a-z0-9]+-(?:target|visitor)@realstack\.test$/i.test(email)) {
    throw new Error('Refusing to clean a visitor without a unique P11 QA email.')
  }
  const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/admin/sites/${site}/end-users`) && response.request().method() === 'GET')
  await page.goto(`/studio/${site}/end-users`)
  const response = await loaded
  expect(response.status()).toBe(200)
  const payload = await response.json() as { items?: { id: string; email: string }[] }
  const matches = (payload.items ?? []).filter((item) => item.email === email)
  if (matches.length === 0) return
  if (matches.length !== 1) throw new Error(`Refusing to delete ambiguous P11 visitor email ${email}.`)
  const id = matches[0]!.id
  if (expectedId && id !== expectedId) throw new Error(`Refusing to delete ${email}: its user ID differs from the created ID.`)
  await deleteVisitor(page, id, email)
}
