import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Published cross-entity activity feed and Wiki filter', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `activity-feed-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Activity Feed E2E' }) })).status()).toBe(201)
  for (const recipe of ['social-community', 'wiki-knowledge']) expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/${recipe}/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Published post', body: 'Activity post' }, slug: 'activity-post', status: 'published' }) })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Published wiki', body: 'Activity wiki' }, slug: 'activity-wiki', status: 'published' }) })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'DraftSecretActivity' }, slug: 'activity-draft', status: 'draft' }) })).ok).toBeTruthy()
  const all = await request.get(`${API}/api/v1/render/${temporarySite}/activity?limit=10`)
  expect(all.status()).toBe(200); const payload = JSON.stringify(await all.json())
  expect(payload).toContain('Published post'); expect(payload).toContain('Published wiki'); expect(payload).not.toContain('DraftSecretActivity')
  const wiki = await request.get(`${API}/api/v1/render/${temporarySite}/activity?kind=wiki`)
  expect(wiki.status()).toBe(200); const wikiPayload = JSON.stringify(await wiki.json())
  expect(wikiPayload).toContain('Published wiki'); expect(wikiPayload).not.toContain('Published post')
  const pageSeed = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'activity-live', path: '/activity-live', title: 'Activity', status: 'published', tree: [{ id: 'activity', type: 'ui.activity_feed' }] }) })
  expect(pageSeed.ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/activity-live`); await expect(page.getByTestId('activity-feed-widget')).toBeVisible()
  await page.getByRole('button', { name: 'Wiki' }).click(); await expect(page.getByText('Published wiki')).toBeVisible(); await expect(page.getByText('Published post')).toHaveCount(0)
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
