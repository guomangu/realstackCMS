import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Canvas share bar metadata, copy feedback and feed links', async ({ request, page }) => {
  await registerFirstUser(); const slug = `share-bar-${Date.now().toString(36)}`
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Share Bar E2E' }) })).status()).toBe(201)
    const meta = await request.get(`${API}/api/v1/render/${slug}/share-meta?path=/guide&title=Guide`)
    expect(meta.status()).toBe(200)
    const data = await meta.json() as { canonicalUrl?: string; sharePath?: string; feedXmlUrl?: string; feedJsonUrl?: string }
    for (const key of ['canonicalUrl', 'sharePath', 'feedXmlUrl', 'feedJsonUrl'] as const) expect(data[key]).toBeTruthy()
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'share-test', path: '/share-test', title: 'Share test', status: 'published', tree: [{ id: 'share', type: 'ui.share_bar', props: { path: '/guide', title: 'Partager le guide', label: 'Copier le lien' } }] }) })).status()).toBe(201)
    const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
    page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
    await page.goto(`/s/${slug}/share-test`); await expect(page.getByTestId('share-bar-widget')).toBeVisible()
    await page.getByTestId('share-copy-btn').click(); await expect(page.getByText('Lien copié !')).toBeVisible()
    await expect(page.getByRole('link', { name: /RSS/ })).toBeVisible(); await expect(page.getByRole('link', { name: /JSON Feed/ })).toBeVisible()
    expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
