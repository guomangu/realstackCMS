import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { deleteDrupalCanvasSite, seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `blueprint-${Date.now().toString(36)}`
let temporarySite = ''
test.afterEach(async () => {
  if (!temporarySite) return
  const site = temporarySite; temporarySite = ''
  await deleteDrupalCanvasSite(site)
})
test('Canvas Pathauto URLs & Blueprint export/apply parity', async ({ request }) => {
  const site = newSlug(); temporarySite = site; await seedDrupalCanvasSite(site)
  const resolved = await (await request.get(`${API}/api/v1/render/${site}/resolve?path=/`)).json() as { resolvedTree?: unknown }
  const tree = JSON.stringify(resolved.resolvedTree)
  expect(tree).toMatch(/ContentCard/); expect(tree).toMatch(/"href":"[^"]*\/articles\/article-/)
  const response = await apiFetch(`/api/v1/ai/export/${site}`)
  expect(response.ok).toBeTruthy()
  const exported = await response.json() as { pages?: { tree?: unknown }[]; entityTypes?: { pathPattern?: string }[]; taxonomies?: unknown; globalRegions?: unknown }
  expect(exported.pages?.[0]?.tree).toBeTruthy(); expect(exported.entityTypes?.[0]?.pathPattern).toBeTruthy()
  expect(exported.taxonomies).toBeTruthy(); expect(exported.globalRegions).toBeTruthy()
  const applied = await apiFetch('/api/v1/ai/blueprint', { method: 'POST', body: JSON.stringify({ dryRun: true, blueprint: exported }) })
  expect(applied.status()).toBe(200)
})

test('Browser ContentCard click-through to entity detail + Studio Global Region create', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); temporarySite = site; await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), failures: string[] = []
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/canvas`)
  await page.getByText('Régions Globales', { exact: false }).click()
  await page.getByRole('button', { name: /\+ Pied de page/ }).click()
  await page.goto(`/s/${site}`)
  const card = page.getByRole('link', { name: /À la une/ }).first()
  await expect(card).toBeVisible()
  await Promise.all([page.waitForURL(new RegExp(`/s/${site}/articles/article-4$`)), card.click()])
  await expect(page.getByText('Découvrez notre sélection', { exact: true })).toBeVisible()
  await expect(page.getByText('À la une', { exact: true })).toBeVisible()
  await expect(page.getByText('Publication introuvable', { exact: true })).toHaveCount(0)
  expect(failures).toEqual([]); expect(errors).toEqual([])
})
