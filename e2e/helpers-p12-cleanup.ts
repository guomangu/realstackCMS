import { expect, type Page } from '@playwright/test'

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
