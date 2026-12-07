import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Wiki document neighbors and interactive Studio form preview', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `neighbors-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Neighbors E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  for (const [slug, title, status] of [['prev', 'Previous page', 'published'], ['middle', 'Middle page', 'published'], ['next', 'Next page', 'published'], ['draft', 'Draft neighbor', 'draft']]) {
    expect((await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title, body: title }, slug, status }) })).ok).toBeTruthy()
  }
  const neighbors = await request.get(`${API}/api/v1/render/${temporarySite}/neighbors/wiki-page/middle`)
  expect(neighbors.status()).toBe(200); const payload = await neighbors.json() as { prev?: { slug?: string }; next?: { slug?: string } }
  expect(payload.prev?.slug).toBe('prev'); expect(payload.next?.slug).toBe('next'); expect(JSON.stringify(payload)).not.toContain('Draft neighbor')
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'preview-form', name: 'Preview form', fields: [{ name: 'title', type: 'text' }] }) })
  expect(form.ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'neighbors-live', path: '/neighbors-live', title: 'Neighbors', status: 'published', tree: [{ id: 'neighbors', type: 'ui.doc_neighbors', props: { entityUid: 'wiki-page', slug: 'middle' } }] }) })).ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/neighbors-live`); await expect(page.getByTestId('doc-neighbors-widget')).toBeVisible()
  await expect(page.getByRole('link', { name: /Previous page/ })).toBeVisible(); await expect(page.getByRole('link', { name: /Next page/ })).toBeVisible()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await page.getByText('Preview form').click(); await page.getByRole('button', { name: 'Aperçu interactif' }).click()
  await expect(page.getByTestId('form-studio-preview')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
