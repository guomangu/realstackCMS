import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Public Webform statistics expose published submissions only', async ({ request, page }) => {
  await registerFirstUser(); const slug = `form-stats-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Form Stats E2E' }) })).status()).toBe(201)
    for (const [uid, status] of [['feedback', 'published'], ['hidden-form', 'draft']]) expect((await apiFetch(`/api/v1/admin/sites/${slug}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: uid, status, isPublished: status === 'published', moderationEnabled: true, fields: [{ name: 'message', type: 'text', required: true }] }) })).ok).toBeTruthy()
    const submission = await apiFetch(`/api/v1/forms/${slug}/feedback/submissions`, { method: 'POST', body: JSON.stringify({ data: { message: 'Helpful feedback' } }) })
    expect(submission.ok).toBeTruthy(); const entry = await submission.json() as { id: string }
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/submissions/${entry.id}/moderate`, { method: 'POST', body: JSON.stringify({ status: 'published' }) })).status()).toBe(200)
    const stats = await request.get(`${API}/api/v1/render/${slug}/forms/feedback/stats`)
    expect(stats.status()).toBe(200); expect((await stats.json() as { publishedSubmissions: number }).publishedSubmissions).toBe(1)
    expect((await request.get(`${API}/api/v1/render/${slug}/forms/hidden-form/stats`)).status()).toBe(404)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'stats-form', path: '/stats-form', title: 'Form Stats', status: 'published', tree: [{ id: 'stats', type: 'ui.form_stats', props: { uid: 'feedback', title: 'Participations' } }] }) })).ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/stats-form`); await expect(page.getByTestId('form-stats-widget')).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
