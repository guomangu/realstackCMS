import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Canvas callout rendering and site health published-page check', async ({ request, page }) => {
  await registerFirstUser(); const slug = `callout-health-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Callout Health E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'callout-live', path: '/callout-live', title: 'Callout', status: 'published', tree: [{ id: 'callout', type: 'ui.callout_box', props: { variant: 'tip', title: 'Astuce Wiki', text: 'Contenu vérifié' } }] }) })
    expect(created.status()).toBe(201)
    const health = await apiFetch(`/api/v1/admin/sites/${slug}/health`)
    expect(health.status()).toBe(200)
    const report = await health.json() as { checks: { publishedPagesCount: number } }
    expect(report.checks.publishedPagesCount).toBeGreaterThanOrEqual(1)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/callout-live`)
    const widget = page.getByTestId('callout-box-widget'); await expect(widget).toBeVisible(); await expect(widget).toContainText('Astuce Wiki')
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
