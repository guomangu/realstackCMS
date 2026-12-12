import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Wiki reading stats, visitor password change and Canvas stats widget', async ({ request, page }) => {
  await registerFirstUser(); const slug = `reading-stats-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Reading Stats E2E' }) })).status()).toBe(201)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
    expect((await apiFetch(`/api/v1/cms/${slug}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Guide lecture', body: 'Un guide avec plusieurs mots pour calculer une durée de lecture raisonnable.' }, slug: 'guide-lecture', status: 'published' }) })).ok).toBeTruthy()
    expect((await apiFetch(`/api/v1/cms/${slug}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Draft hidden', body: 'Secret draft' }, slug: 'draft-hidden', status: 'draft' }) })).ok).toBeTruthy()
    const stats = await request.get(`${API}/api/v1/render/${slug}/doc-stats/wiki-page/guide-lecture`)
    expect(stats.status()).toBe(200); const metrics = await stats.json() as { wordCount: number; readingMinutes: number }
    expect(metrics.wordCount).toBeGreaterThan(0); expect(metrics.readingMinutes).toBeGreaterThanOrEqual(1)
    expect((await request.get(`${API}/api/v1/render/${slug}/doc-stats/wiki-page/draft-hidden`)).status()).toBe(404)
    const email = `reader-${slug}@test.io`, oldPassword = 'Visitor-Secret-123', newPassword = 'Reader-Changed-456'
    const registration = await apiFetch(`/api/v1/public/${slug}/auth/register`, { method: 'POST', body: JSON.stringify({ email, password: oldPassword, displayName: 'Reader' }) })
    expect(registration.status()).toBe(201)
    const { jwt } = await registration.json() as { jwt: string }
    const changed = await apiFetch(`/api/v1/public/${slug}/auth/password`, { method: 'POST', headers: { authorization: `Bearer ${jwt}` }, body: JSON.stringify({ currentPassword: oldPassword, newPassword }) })
    expect(changed.status()).toBe(200)
    expect((await apiFetch(`/api/v1/public/${slug}/auth/login`, { method: 'POST', body: JSON.stringify({ email, password: newPassword }) })).status()).toBe(200)
    expect((await apiFetch(`/api/v1/public/${slug}/auth/login`, { method: 'POST', body: JSON.stringify({ email, password: oldPassword }) })).status()).toBe(401)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'stats-live', path: '/stats-live', title: 'Stats', status: 'published', tree: [{ id: 'stats', type: 'ui.reading_stats', props: { entityUid: 'wiki-page', slug: 'guide-lecture' } }] }) })).ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/stats-live`); await expect(page.getByTestId('reading-stats-widget')).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
