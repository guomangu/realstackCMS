import { expect, test } from '@playwright/test'
import { trackPageErrors } from '../helpers'
import { loginAdmin } from '../helpers-p10-photo'
import { createP12Site } from '../helpers-p12-site'

test('Studio ouvre et recharge un deep link de contenu dynamique', async ({ page }) => {
  const email = process.env.P10_ADMIN_EMAIL, password = process.env.P10_ADMIN_PASSWORD
  expect(email, 'P10_ADMIN_EMAIL is required for the local Studio E2E').toBeTruthy()
  expect(password, 'P10_ADMIN_PASSWORD is required for the local Studio E2E').toBeTruthy()
  const site = `p20-deep-${Date.now().toString(36)}`, entry = `p20-entry-${Date.now().toString(36)}`
  const apiOrigin = new URL(test.info().project.use.baseURL as string).origin.replace(/:\d+$/, ':3000')
  const errors = trackPageErrors(page), hydrationErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error' && message.text().includes('#418')) hydrationErrors.push(message.text()) })
  let siteCreated = false
  await loginAdmin(page, email!, password!)
  try {
    await createP12Site(page, 'P20 Dynamic Route QA', site, () => { siteCreated = true })
    const entity = await page.request.post(`${apiOrigin}/api/v1/admin/sites/${site}/entity-types`, { data: { uid: 'article', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Titre', fieldType: 'string' }] } })
    expect(entity.status()).toBe(201)
    const record = await page.request.post(`${apiOrigin}/api/v1/cms/${site}/article`, { data: { data: { title: 'P20 deep link QA' }, slug: entry, status: 'draft' } })
    expect(record.status()).toBe(201)
    const route = `/studio/${site}/content/article`
    for (let reload = 0; reload < 2; reload++) {
      const response = reload ? await page.reload() : await page.goto(route)
      expect(response?.status()).toBe(200)
      await expect(page).toHaveURL(new RegExp(`${route}$`))
      await expect(page.getByRole('heading', { name: 'Contenus : Articles', exact: true })).toBeVisible()
      await expect(page.getByRole('button', { name: `Ouvrir ${entry}`, exact: true })).toBeVisible()
    }
    expect(errors).toEqual([])
    expect(hydrationErrors).toEqual([])
  } finally {
    if (siteCreated) expect((await page.request.delete(`${apiOrigin}/api/v1/admin/sites/${site}`, { timeout: 10_000 })).status()).toBe(200)
  }
})
