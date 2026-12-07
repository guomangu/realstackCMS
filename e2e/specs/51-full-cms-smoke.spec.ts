import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Full CMS journey: Wiki recipe, theme transfer, forms and public widgets', async ({ request, page }) => {
  await registerFirstUser(); const slug = `cms-smoke-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Full CMS Smoke E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/theme`, { method: 'PATCH', body: JSON.stringify({ mode: 'dim' }) })).ok).toBeTruthy()
    const exportTheme = await apiFetch(`/api/v1/admin/sites/${slug}/theme/export`)
    expect(exportTheme.status()).toBe(200); const theme = await exportTheme.json()
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/theme/import`, { method: 'POST', body: JSON.stringify({ theme }) })).status()).toBe(200)
    const form = await apiFetch(`/api/v1/admin/sites/${slug}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'smoke-contact', name: 'Smoke Contact', isPublished: true, fields: [{ name: 'email', type: 'email', required: true }] }) })
    expect(form.ok).toBeTruthy()
    const forms = await request.get(`${API}/api/v1/render/${slug}/forms`)
    expect(forms.status()).toBe(200); expect(await forms.text()).toContain('smoke-contact')
    const health = await apiFetch(`/api/v1/admin/sites/${slug}/health`)
    expect(health.status()).toBe(200); expect(JSON.stringify(await health.json())).toContain('publishedPagesCount')
    for (const route of ['summary', 'navigation']) expect((await request.get(`${API}/api/v1/render/${slug}/${route}`)).status()).toBe(200)
    const home = await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'CMS Home', status: 'published', tree: [{ id: 'toc', type: 'ui.wiki_toc' }, { id: 'forms', type: 'ui.forms_directory' }, { id: 'nav', type: 'ui.site_nav' }] }) })
    expect(home.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/`); await expect(page.locator('main')).toBeVisible()
    await expect(page.getByTestId('site-nav-widget')).toBeVisible(); await expect(page.getByTestId('forms-directory-widget')).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
