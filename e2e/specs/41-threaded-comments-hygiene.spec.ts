import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Threaded published comments and embedded repeater counter update', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `threaded-comments-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Threaded Comments E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const parentRes = await apiFetch(`/api/v1/cms/${temporarySite}/comment`, { method: 'POST', body: JSON.stringify({ data: { author: 'Alice', body: 'Parent comment', postSlug: 'bienvenue' }, status: 'published' }) })
  expect(parentRes.ok).toBeTruthy(); const parent = await parentRes.json() as { id: string }
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/comment`, { method: 'POST', body: JSON.stringify({ data: { author: 'Bob', body: 'Nested reply', postSlug: 'bienvenue', parentId: parent.id }, status: 'published' }) })).ok).toBeTruthy()
  await apiFetch(`/api/v1/cms/${temporarySite}/comment`, { method: 'POST', body: JSON.stringify({ data: { author: 'Bot', body: 'DraftSecretReply', postSlug: 'bienvenue', parentId: parent.id }, status: 'draft' }) })
  const comments = await request.get(`${API}/api/v1/render/${temporarySite}/comments`)
  expect(comments.status()).toBe(200); const payload = JSON.stringify(await comments.json())
  expect(payload).toContain('Parent comment'); expect(payload).toContain('Nested reply'); expect(payload).toContain('replies'); expect(payload).not.toContain('DraftSecretReply')
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'reply-form', name: 'Reply form', isPublished: true, fields: [{ name: 'responses', type: 'repeater', minItems: 1, maxItems: 3, fields: [{ name: 'response', type: 'text' }] }] }) })
  expect(form.ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'comments-live', path: '/comments-live', title: 'Comments', status: 'published', tree: [{ id: 'list', type: 'ui.comment_list' }, { id: 'form', type: 'ui.form_embed', props: { formUid: 'reply-form' } }] }) })).ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/comments-live`); await expect(page.getByTestId('comment-reply-list')).toBeVisible()
  const count = page.getByTestId('repeater-count'); await expect(count).toBeVisible(); const before = await count.textContent()
  await page.getByRole('button', { name: '+ Ajouter' }).click(); await expect(count).not.toHaveText(before ?? '')
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
