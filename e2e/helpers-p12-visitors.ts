import { expect, type Page } from '@playwright/test'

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
