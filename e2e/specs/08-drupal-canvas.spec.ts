import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { deleteDrupalCanvasSite, seedDrupalCanvasSite } from '../helpers-canvas'

const slug = () => `canvas-${Date.now().toString(36)}`
let temporarySite = ''
test.afterEach(async () => {
  if (!temporarySite) return
  const site = temporarySite; temporarySite = ''
  await deleteDrupalCanvasSite(site)
})
test('Drupal Recipes, Canvas AST & SSR HTML lifecycle', async ({ request }) => {
  const site = slug(); temporarySite = site; await seedDrupalCanvasSite(site)
  const tax = await (await apiFetch(`/api/v1/admin/sites/${site}/taxonomies`)).json() as { data?: { machineName?: string; name?: string }[]; taxonomies?: { machineName?: string; name?: string }[] }
  expect(JSON.stringify(tax)).toContain('categories')
  const regions = await (await apiFetch(`/api/v1/admin/sites/${site}/regions`)).json(); expect(JSON.stringify(regions)).toContain('header')
  const invalid = await apiFetch(`/api/v1/admin/sites/${site}/canvas/validate`, { method: 'POST', body: JSON.stringify({ tree: [{ type: 'ui.horizontal_carousel', slots: { items: [{ type: 'ui.heading_text' }] } }] }) })
  expect(invalid.ok).toBeTruthy(); expect((await invalid.json() as { valid: boolean; errors: string[] }).valid).toBe(false)
  const resolved = await (await request.get(`${API}/api/v1/render/${site}/resolve?path=/`)).json() as { resolvedTree?: unknown; globalRegions?: { header?: unknown[] } }
  const tree = JSON.stringify(resolved.resolvedTree); expect(tree).toMatch(/VisualQueryList|core\.visual_query/)
  expect((tree.match(/ContentCard|ui\.content_card/g) ?? []).length).toBeGreaterThanOrEqual(3)
  expect(resolved.globalRegions?.header?.length ?? 0).toBeGreaterThanOrEqual(1)
  const ssr = await request.get(`${API}/s/${site}`), html = await ssr.text()
  expect(ssr.status()).toBe(200); expect(html).toContain('<main>'); expect(html).toMatch(/Actualités|Guides|Tests/); expect(html).not.toContain('<script>alert')
})

test('Studio Canvas, Taxonomies, Views, Code Components & Public Render', async ({ page }) => {
  await registerFirstUser(); const site = slug(); temporarySite = site; await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), failures: string[] = []
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/)
  for (const route of ['taxonomies', 'views', 'canvas', 'code-components']) {
    await page.goto(`/studio/${site}/${route}`); await expect(page.locator('h1').first()).toBeVisible(); await expect(page.locator('main').first()).toBeVisible()
    if (route === 'canvas') {
      await page.locator('main').first().getByRole('button', { name: 'Articles', exact: true }).first().click()
      for (const label of ['Arbre des calques', 'Palette de composants', 'Recette : Blog & Carrousel']) await expect(page.getByText(label, { exact: false }).first()).toBeVisible()
    }
  }
  await page.goto(`/s/${site}`); await expect(page.getByRole('button', { name: 'Suivant' })).toBeVisible(); await expect(page.getByText(/Actualités|Guides|Tests/).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([])
})
