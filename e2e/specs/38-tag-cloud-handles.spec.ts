import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Published tag cloud and normalized accented author handles', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `tag-cloud-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Tag Cloud E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Architecture guide', body: 'A guide #architecture', author: 'Équipe technique' }, slug: 'architecture-guide', status: 'published' }) })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Secret draft', body: '#secretDraftTag' }, slug: 'secret-draft', status: 'draft' }) })).ok).toBeTruthy()
  const tags = await request.get(`${API}/api/v1/render/${temporarySite}/tags`)
  expect(tags.status()).toBe(200); const tagList = await tags.text(); expect(tagList).toContain('architecture'); expect(tagList).not.toContain('secretDraftTag')
  const author = await request.get(`${API}/api/v1/render/${temporarySite}/authors/equipe-technique`); expect(author.status()).toBe(200)
  const pageSeed = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'tags-live', path: '/tags-live', title: 'Tags', status: 'published', tree: [{ id: 'tags', type: 'ui.tag_cloud' }] }) })
  expect(pageSeed.ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/tags-live`); await expect(page.getByTestId('tag-cloud-widget')).toBeVisible()
  await page.getByRole('button', { name: /#?architecture/i }).click()
  await expect(page.getByText('Architecture guide')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
