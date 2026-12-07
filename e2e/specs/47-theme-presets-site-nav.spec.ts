import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Theme preset export/import and published site navigation', async ({ request, page }) => {
  await registerFirstUser(); const slug = `theme-nav-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Theme Nav E2E' }) })).status()).toBe(201)
    for (const [pageSlug, path] of [['guide', '/guide'], ['nav-live', '/nav-live']]) {
      const tree = pageSlug === 'nav-live' ? [{ id: 'nav', type: 'ui.site_nav' }] : []
      expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: pageSlug, path, title: pageSlug, status: 'published', tree }) })).status()).toBe(201)
    }
    const navigation = await request.get(`${API}/api/v1/render/${slug}/navigation`)
    expect(navigation.status()).toBe(200); const nav = JSON.stringify(await navigation.json())
    expect(nav).toContain('/guide'); expect(nav).toContain('/nav-live'); expect(nav).not.toContain('draft')
    const exported = await apiFetch(`/api/v1/admin/sites/${slug}/theme/export`)
    expect(exported.status()).toBe(200); const theme = await exported.json()
    const imported = await apiFetch(`/api/v1/admin/sites/${slug}/theme/import`, { method: 'POST', body: JSON.stringify({ theme }) })
    expect(imported.status()).toBe(200)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/nav-live`); const widget = page.getByTestId('site-nav-widget'); await expect(widget).toBeVisible()
    await expect(widget.getByRole('link', { name: /guide/ })).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
