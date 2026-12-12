import { expect, type Page } from '@playwright/test'

const site = 'social-community-1'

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
