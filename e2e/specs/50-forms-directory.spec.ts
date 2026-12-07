import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Public forms directory lists published forms only', async ({ request, page }) => {
  await registerFirstUser(); const slug = `forms-directory-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Forms Directory E2E' }) })).status()).toBe(201)
    for (const [uid, name, status] of [['contact-pub', 'Contact Public', 'published'], ['secret-draft', 'Formulaire Brouillon', 'draft']]) {
      expect((await apiFetch(`/api/v1/admin/sites/${slug}/forms`, { method: 'POST', body: JSON.stringify({ uid, name, isPublished: status === 'published', status, contentMapping: { enabled: true, mode: 'create' }, fields: [{ name: 'message', type: 'text' }] }) })).ok).toBeTruthy()
    }
    const directory = await request.get(`${API}/api/v1/render/${slug}/forms`)
    expect(directory.status()).toBe(200); const payload = await directory.text()
    expect(payload).toContain('contact-pub'); expect(payload).not.toContain('secret-draft'); expect(payload).not.toContain('contentMapping')
    const pageSeed = await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'forms-live', path: '/forms-live', title: 'Forms', status: 'published', tree: [{ id: 'directory', type: 'ui.forms_directory', props: { title: 'Formulaires disponibles' } }] }) })
    expect(pageSeed.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/forms-live`); const widget = page.getByTestId('forms-directory-widget')
    await expect(widget).toBeVisible(); await expect(widget).toContainText('Contact Public')
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
