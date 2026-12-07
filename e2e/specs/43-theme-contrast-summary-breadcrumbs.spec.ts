import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Published site summary, contrast badge and Canvas breadcrumb hierarchy', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `summary-breadcrumbs-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Summary Breadcrumbs E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Published guide', body: '#architecture', author: 'alice', likes: 3 }, slug: 'published-guide', status: 'published' }) })
  await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'DraftLeakSummary', body: '#secret' }, slug: 'draft-leak', status: 'draft' }) })
  const summary = await request.get(`${API}/api/v1/render/${temporarySite}/summary`)
  expect(summary.status()).toBe(200); const data = await summary.json() as { contrastRatio: number; stats: unknown; topTags: unknown[]; topContributors: unknown[] }
  expect(data.contrastRatio).toBeGreaterThan(4.5); expect(data.stats).toBeTruthy(); expect(data.topTags.length).toBeGreaterThan(0); expect(data.topContributors.length).toBeGreaterThan(0)
  expect(JSON.stringify(data)).not.toContain('DraftLeakSummary'); expect(JSON.stringify(data)).not.toContain('secret')
  await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'section-a', path: '/guide/section-a', title: 'Section A', status: 'published', tree: [{ id: 'crumbs', type: 'ui.breadcrumbs_bar' }] }) })
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/theme`)
  await expect(page.getByTestId('theme-contrast-badge')).toContainText('✓ AA')
  await page.goto(`/s/${temporarySite}/guide/section-a`); const crumbs = page.getByTestId('breadcrumbs-bar')
  await expect(crumbs).toBeVisible(); await expect(crumbs.getByRole('link', { name: 'Accueil' })).toBeVisible()
  await expect(crumbs.getByRole('link', { name: 'guide' })).toBeVisible(); await expect(crumbs.getByText('section-a')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
