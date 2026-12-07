import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Public Wiki Markdown export serves published pages only', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `markdown-wiki-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Markdown Wiki E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Architecture guide', body: 'Markdown export body.' }, slug: 'architecture-guide', status: 'published' }) })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'DraftSecretMd', body: 'Hidden markdown.' }, slug: 'draft-md', status: 'draft' }) })).ok).toBeTruthy()
  const markdown = await request.get(`${API}/api/v1/render/${temporarySite}/markdown/wiki-page/architecture-guide`)
  expect(markdown.status()).toBe(200); expect(markdown.headers()['content-type']).toContain('text/markdown')
  const body = await markdown.text(); expect(body).toMatch(/^---\s/m); expect(body).toContain('# Architecture guide'); expect(body).toContain('Markdown export body.')
  expect((await request.get(`${API}/api/v1/render/${temporarySite}/markdown/wiki-page/draft-md`)).status()).toBe(404)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'md-live', path: '/md-live', title: 'Markdown', status: 'published', tree: [{ id: 'markdown', type: 'ui.markdown_export' }] }) })).ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/md-live`); await expect(page.getByTestId('markdown-export-widget')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
