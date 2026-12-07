import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Trending API ranks published posts and Canvas widget stays clean', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `trending-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Trending E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  for (const [slug, title, likes, status] of [['top-post', 'Top Trending Post', 12, 'published'], ['second-post', 'Second Trending Post', 2, 'published'], ['secret-draft', 'SecretDraftTrending', 999, 'draft']]) {
    expect((await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title, body: title, likes }, slug, status }) })).ok).toBeTruthy()
  }
  const trending = await request.get(`${API}/api/v1/render/${temporarySite}/trending?entity=post&limit=5`)
  expect(trending.status()).toBe(200)
  const payload = JSON.stringify(await trending.json())
  expect(payload).toContain('Top Trending Post'); expect(payload).toContain('Second Trending Post'); expect(payload).not.toContain('SecretDraftTrending')
  expect(payload.indexOf('Top Trending Post')).toBeLessThan(payload.indexOf('Second Trending Post'))
  const pageSeed = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'trending-live', path: '/trending-live', title: 'Trending', status: 'published', tree: [{ id: 'trend1', type: 'ui.trending_feed', props: { entityUid: 'post', title: 'Tendances live' } }] }) })
  expect(pageSeed.ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/trending-live`)
  await expect(page.getByTestId('trending-feed-widget')).toBeVisible(); await expect(page.getByText('Top Trending Post')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
