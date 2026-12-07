import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Community counters, optional theme URLs and stats manifest/widget', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `community-stats-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Community Stats E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Published', body: 'Post', likes: 3 }, slug: 'published', status: 'published' }) })
  await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Draft only' }, slug: 'draft-only', status: 'draft' }) })
  const statsRes = await request.get(`${API}/api/v1/render/${temporarySite}/community-stats`)
  expect(statsRes.status()).toBe(200)
  const stats = await statsRes.json() as { publishedPosts: number; publishedWikiPages: number; publishedComments: number; totalLikes: number; contributorsCount: number }
  for (const key of ['publishedPosts', 'publishedWikiPages', 'publishedComments', 'totalLikes', 'contributorsCount'] as const) expect(stats[key]).toBeGreaterThanOrEqual(0)
  expect(stats.publishedPosts).toBeGreaterThan(0); expect(JSON.stringify(stats)).not.toContain('Draft only')
  const theme = await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ variables: { backgroundVideoUrl: '', logoUrl: '' } }) })
  expect(theme.ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'stats-live', path: '/stats-live', title: 'Stats', status: 'published', tree: [{ id: 'stats1', type: 'ui.community_stats', props: { title: 'Statistiques live' } }] }) })).ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/theme`)
  await expect(page.getByTestId('theme-manifest-link')).toBeVisible(); await expect(page.getByText('Variables du site')).toBeVisible()
  await page.goto(`/s/${temporarySite}/stats-live`)
  await expect(page.getByTestId('community-stats-widget')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
