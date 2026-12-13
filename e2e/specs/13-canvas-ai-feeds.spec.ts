import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'
import { seedDrupalCanvasSite } from '../helpers-canvas'

const newSlug = () => `canvas-feed-${Date.now().toString(36)}`
test('API Canvas generate and RSS/JSON feeds', async ({ request }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const generated = await apiFetch(`/api/v1/admin/sites/${site}/canvas/generate`, { method: 'POST', body: '{}' })
  expect(generated.status()).toBe(200)
  const tree = (await generated.json() as { tree: unknown[] }).tree; expect(tree.length).toBeGreaterThan(0)
  const rss = await request.get(`${API}/api/v1/render/${site}/feed.xml`), rssText = await rss.text()
  expect(rss.status()).toBe(200); expect(rssText).toContain('<rss version="2.0"'); expect(rssText).toContain('/articles/article-1')
  const json = await request.get(`${API}/api/v1/render/${site}/feed.json`), feed = await json.json() as { version?: string }
  expect(json.status()).toBe(200); expect(feed.version).toBe('https://jsonfeed.org/version/1.1')
  const html = await (await request.get(`${API}/s/${site}`)).text(); expect(html).toContain('application/rss+xml')
})

test('Studio Canvas preset, clone and undo', async ({ page }) => {
  await registerFirstUser(); const site = newSlug(); await seedDrupalCanvasSite(site)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(`${r.status()} ${r.url()}`) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test')
  await page.getByPlaceholder('••••••••').fill('E2e-Secret-123'); await page.getByRole('button', { name: 'Se connecter' }).click()
  await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${site}/canvas`)
  await page.getByRole('button', { name: '+ Section Hero + CTA' }).click()
  const duplicateButtons = page.getByRole('button', { name: 'Dupliquer' })
  const beforeDuplicate = await duplicateButtons.count()
  await duplicateButtons.first().click()
  await expect.poll(() => duplicateButtons.count()).toBeGreaterThan(beforeDuplicate)
  await page.getByRole('button', { name: 'Annuler' }).click()
  await expect(duplicateButtons).toHaveCount(beforeDuplicate)
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
