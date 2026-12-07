import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Contributor grid excludes drafts and public form shows submission summary', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `contributors-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Contributors E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  for (const [slug, title, author, status] of [['alice-one', 'Alice contribution one', 'alice', 'published'], ['alice-two', 'Alice contribution two', 'alice', 'published'], ['draft-secret', 'Draft contributor leak', 'hidden-author', 'draft']]) {
    expect((await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title, body: title, author }, slug, status }) })).ok).toBeTruthy()
  }
  const contributors = await request.get(`${API}/api/v1/render/${temporarySite}/contributors`)
  expect(contributors.status()).toBe(200); const payload = await contributors.text()
  expect(payload).toContain('alice'); expect(payload).not.toContain('hidden-author'); expect(payload).not.toContain('Draft contributor leak')
  expect(payload).toMatch(/count|contributions|posts/i)
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'contact-live', name: 'Contact live', isPublished: true, fields: [{ name: 'name', type: 'text', label: 'Votre nom', required: true }] }) })
  expect(form.ok).toBeTruthy()
  const pageSeed = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'contrib-live', path: '/contrib-live', title: 'Contributors', status: 'published', tree: [{ id: 'contributors', type: 'ui.contributors_grid' }, { id: 'contact', type: 'ui.form_embed', props: { formUid: 'contact-live' } }] }) })
  expect(pageSeed.ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/contrib-live`)
  await expect(page.getByTestId('contributors-grid-widget')).toBeVisible()
  await page.getByLabel('Votre nom').fill('E2E Visitor'); await page.getByRole('button', { name: /Envoyer|Soumettre/ }).click()
  await expect(page.getByTestId('form-submission-summary')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
