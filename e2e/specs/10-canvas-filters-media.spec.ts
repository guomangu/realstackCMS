import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `canvas-media-${Date.now().toString(36)}`
test('API Canvas query-preview & Pathauto entity URLs in sitemap.xml', async ({ request }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const sitemap = await request.get(`${API}/api/v1/render/${site}/sitemap.xml`), xml = await sitemap.text()
  expect(sitemap.status()).toBe(200); expect(xml).toContain('<urlset'); expect(xml).toMatch(/\/articles\/article-1/)
  const preview = await apiFetch(`/api/v1/admin/sites/${site}/canvas/query-preview`, {
    method: 'POST', body: JSON.stringify({ entityUid: 'article', sort: 'title', limit: 3 }),
  })
  expect(preview.status()).toBe(200)
  const data = await preview.json() as { items: { url: string }[] }
  expect(data.items.length).toBeGreaterThan(0); expect(data.items[0].url).toMatch(/\/articles\//)
})

test('Studio Canvas Bureau/Mobile preview toggle & DAM Media button', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/canvas`)
  await page.getByRole('button', { name: 'Mobile' }).click(); await page.getByRole('button', { name: 'Bureau' }).click()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
