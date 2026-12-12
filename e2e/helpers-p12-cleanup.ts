import { expect, test, type BrowserContext, type Page } from '@playwright/test'
import { ensureP12AdminSession, withP12CleanupTimeout } from './helpers-p12-site'
import { deleteP12Visitor } from './helpers-p12-visitors'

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
  const siteInfo = page.getByText(`/${site} —`, { exact: false })
  const matchCount = await siteInfo.count()
  if (!matchCount) return
  if (matchCount !== 1) throw new Error(`Refusing to delete ambiguous P12 site ${site}.`)
  const button = siteInfo.locator('..').getByRole('button', { name: 'Supprimer', exact: true })
  await expect(button).toHaveCount(1)
  page.once('dialog', dialog => dialog.accept())
  const deleted = page.waitForResponse(r => r.url().endsWith(`/api/v1/admin/sites/${site}`) && r.request().method() === 'DELETE')
  await button.click()
  expect((await deleted).status()).toBe(200)
  await expect(button).toHaveCount(0)
}

export async function cleanupP12Journey(context: BrowserContext, page: Page, input: {
  authenticated: boolean; email: string; password: string; site: string; siteCreated: boolean
  visitorEmail: string; targetEmail: string; postSlug: string; filename: string
}) {
  const errors: unknown[] = []
  if (!input.authenticated) return errors
  page.setDefaultTimeout(8_000); page.setDefaultNavigationTimeout(8_000)
  const tasks: [string, () => Promise<void>][] = input.siteCreated ? [
    ['visiteur', () => deleteP12Visitor(page, input.site, input.visitorEmail)],
    ['auteur', () => deleteP12Visitor(page, input.site, input.targetEmail)],
    ['fiche photo', () => deleteP12Document(page, input.site, 'post', input.postSlug)],
    ['contenus de recette', () => deleteP12SeedContent(page, input.site)],
    ['média', () => deleteP12Photo(page, input.site, input.filename)],
    ['site', () => deleteP12Site(page, input.site)],
  ] : [['site', () => deleteP12Site(page, input.site)]]
  try {
    await withP12CleanupTimeout('ensemble du cleanup', async () => {
      try { await ensureP12AdminSession(page, input.email, input.password) } catch (error) { errors.push(error); return }
      for (const [label, cleanup] of tasks) {
        try { await test.step(`Nettoyage UI : ${label}`, cleanup) } catch (error) { errors.push(error) }
      }
    }, 30_000)
  } catch (error) {
    errors.push(error)
    await context.close().catch(closeError => errors.push(closeError))
  }
  return errors
}
