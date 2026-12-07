import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Visitor profile update and Canvas bookmark button', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `profile-bookmark-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Profile Bookmark E2E' }) })).status()).toBe(201)
  const post = await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Bookmark target', body: 'Save me' }, slug: 'bookmark-target', status: 'published' }) })
  expect(post.ok).toBeTruthy(); const doc = await post.json() as { id: string }
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'bookmark-live', path: '/bookmark-live', title: 'Bookmark', status: 'published', tree: [{ id: 'bookmark', type: 'ui.bookmark_button', props: { entityUid: 'post', docId: doc.id, slug: 'bookmark-target', docTitle: 'Bookmark target' } }] }) })).ok).toBeTruthy()
  await page.goto(`/s/${temporarySite}/compte`)
  const email = `profile-${temporarySite}@test.io`
  const registered = await apiFetch(`/api/v1/public/${temporarySite}/auth/register`, { method: 'POST', body: JSON.stringify({ email, password: 'Visitor-Secret-123', displayName: 'Profile Visitor' }) })
  const visitor = await registered.json() as { jwt: string }, auth = { authorization: `Bearer ${visitor.jwt}` }
  const profile = await apiFetch(`/api/v1/public/${temporarySite}/auth/me`, { method: 'PATCH', headers: auth, body: JSON.stringify({ username: 'Public Profile' }) })
  expect(profile.status()).toBe(200); expect(JSON.stringify(await profile.json())).not.toContain('passwordHash')
  const me = await apiFetch(`/api/v1/public/${temporarySite}/auth/me`, { headers: auth }), meData = JSON.stringify(await me.json())
  expect(me.status()).toBe(200); expect(meData).toContain('Public Profile'); expect(meData).not.toContain('passwordHash')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = [], bookmarkStatuses: number[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()); if (r.url().includes('/bookmarks')) bookmarkStatuses.push(r.status()) })
  await page.goto(`/s/${temporarySite}/compte`); await expect(page.getByText('Public Profile')).toBeVisible()
  await page.goto(`/s/${temporarySite}/bookmark-live`)
  const button = page.getByTestId('bookmark-button-widget'); await expect(button).toBeVisible(); await button.click()
  await expect(button).toContainText('✓ Enregistré'); await expect.poll(() => bookmarkStatuses.length).toBeGreaterThan(0)
  expect(bookmarkStatuses.some(status => status === 200 || status === 201)).toBeTruthy()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
