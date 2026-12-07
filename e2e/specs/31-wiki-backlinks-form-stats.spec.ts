import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Wiki backlinks and numeric Webform analytics appear in API and UI', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `backlinks-stats-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Backlinks Stats E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const wikiPage = await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Related guide', body: 'See [[architecture-plateforme]]' }, slug: 'related-guide', status: 'published' }) })
  expect(wikiPage.ok).toBeTruthy()
  const backlinks = await request.get(`${API}/api/v1/render/${temporarySite}/wiki-backlinks/architecture-plateforme`)
  expect(backlinks.status()).toBe(200); expect(await backlinks.text()).toContain('related-guide')
  const uid = 'numeric-feedback'
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: 'Numeric feedback', isPublished: true, fields: [{ name: 'rating', type: 'number', required: true }, { name: 'amount', type: 'number' }] }) })).ok).toBeTruthy()
  for (const rating of [4, 5]) expect((await apiFetch(`/api/v1/forms/${temporarySite}/${uid}/submissions`, { method: 'POST', body: JSON.stringify({ data: { rating, amount: rating * 10 } }) })).ok).toBeTruthy()
  const stats = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/${uid}/stats`)
  expect(stats.status()).toBe(200); expect(JSON.stringify(await stats.json())).toMatch(/submission|count|rating/i)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/wiki/architecture-plateforme`); await expect(page.getByText('Pages liées')).toBeVisible(); await expect(page.getByText('Related guide')).toBeVisible()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await expect(page.getByText(/2 soumissions|2 réponses|2/).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
