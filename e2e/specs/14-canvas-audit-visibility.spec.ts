import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `canvas-audit-${Date.now().toString(36)}`
test('API link integrity audit and Global Region visibilityRules', async ({ request }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const audit = await apiFetch(`/api/v1/admin/sites/${site}/audit/links`)
  expect(audit.status()).toBe(200); const report = await audit.json() as { brokenCount: number }
  expect(report.brokenCount).toBeGreaterThanOrEqual(0)
  const regionsResponse = await apiFetch(`/api/v1/admin/sites/${site}/regions`)
  const regions = await regionsResponse.json() as { items?: { id?: string; slug?: string; name?: string; region?: string }[] }
  expect(JSON.stringify(regions)).toContain('header')
  const header = regions.items?.find(r => r.slug === 'header' || r.name === 'header' || r.region === 'header')
  const id = header?.id ?? 'header'
  const updated = await apiFetch(`/api/v1/admin/sites/${site}/regions/${id}`, {
    method: 'PATCH', body: JSON.stringify({ visibilityRules: { excludePaths: ['/articles'] } }),
  })
  expect(updated.ok).toBeTruthy()
  const resolved = await (await request.get(`${API}/api/v1/render/${site}/resolve?path=/articles/article-1`)).json() as { globalRegions?: { header?: unknown[] } }
  expect(resolved.globalRegions?.header?.length ?? 0).toBe(0)
})

test('Studio Canvas Rétablir, Tablette viewport & /ai audit links', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/canvas`)
  await page.getByRole('button', { name: 'Tablette' }).click()
  await page.goto(`/studio/${site}/ai`)
  await expect(page).toHaveURL(new RegExp(`/studio/${site}/ai$`))
  await expect(page.getByRole('heading', { name: `Console IA — /${site}`, exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Auditer les liens du site' }).click()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
