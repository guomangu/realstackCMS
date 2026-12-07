import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `wiki-search-${Date.now().toString(36)}`
test('Wiki recipe embeds, search API and public search/form rendering', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Wiki Search E2E' }) })).status()).toBe(201)
  const recipe = await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })
  expect(recipe.status()).toBe(200)
  const resolved = await (await request.get(`${API}/api/v1/render/${temporarySite}/resolve?path=/`)).json() as { resolvedTree?: unknown }
  const tree = JSON.stringify(resolved.resolvedTree)
  expect(tree).toContain('ui.form_embed'); expect(tree).toContain('proposer-edition'); expect(tree).toContain('ui.wiki_toc')
  const htmlResponse = await request.get(`${API}/s/${temporarySite}/`), html = await htmlResponse.text()
  expect(htmlResponse.status()).toBe(200); expect(html).toContain('<main>')
  const search = await request.get(`${API}/api/v1/render/${temporarySite}/search?q=Architecture`)
  expect(search.status()).toBe(200); expect(await search.text()).toContain('Architecture de la plateforme')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}`)
  await expect(page.getByPlaceholder('Rechercher sur le site…')).toBeVisible()
  await expect(page.getByText('Proposer une édition')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
