import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Public type directory, relevance-independent likes search and search widget', async ({ request, page }) => {
  await registerFirstUser(); const slug = `search-sort-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Search Sort E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
    for (const [docSlug, title, likes, status] of [['guide-low', 'Architecture guide low', 1, 'published'], ['guide-high', 'Architecture guide high', 20, 'published'], ['guide-draft', 'Architecture Secret Draft', 99, 'draft']]) {
      expect((await apiFetch(`/api/v1/cms/${slug}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title, body: 'Architecture research', likes }, slug: docSlug, status }) })).ok).toBeTruthy()
    }
    const types = await request.get(`${API}/api/v1/render/${slug}/types`)
    expect(types.status()).toBe(200); expect(JSON.stringify(await types.json())).toContain('wiki-page')
    const search = await request.get(`${API}/api/v1/render/${slug}/search?q=Architecture&sort=likes`)
    expect(search.status()).toBe(200); const results = JSON.stringify(await search.json())
    expect(results).toContain('Architecture guide high'); expect(results).toContain('Architecture guide low'); expect(results).not.toContain('Architecture Secret Draft')
    expect(results.indexOf('Architecture guide high')).toBeLessThan(results.indexOf('Architecture guide low'))
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'search-live', path: '/search-live', title: 'Search', status: 'published', tree: [{ id: 'search', type: 'ui.search_bar' }] }) })).ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/search-live`)
    const input = page.getByPlaceholder(/Rechercher sur le site/); await input.fill('Architecture'); await input.press('Enter')
    await expect(page.getByText('Architecture guide high')).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
