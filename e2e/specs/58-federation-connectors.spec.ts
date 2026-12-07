import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Federation connectors reject private URLs and expose runs and feed', async ({ request, page }) => {
  const slug = `federation-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Federation E2E' }) })).status()).toBe(201)
    const rejected = await apiFetch(`/api/v1/admin/sites/${slug}/connectors`, { method: 'POST', body: JSON.stringify({ name: 'Private source', url: 'http://127.0.0.1/private', type: 'rss' }) })
    expect(rejected.status()).toBe(400)
    const connectorResponse = await apiFetch(`/api/v1/admin/sites/${slug}/connectors`, { method: 'POST', body: JSON.stringify({ name: 'Public source', url: 'https://example.com/feed.xml', type: 'rss' }) })
    expect(connectorResponse.ok).toBeTruthy()
    const connector = await connectorResponse.json()
    const runs = await apiFetch(`/api/v1/admin/sites/${slug}/connectors/${connector.id}/runs`)
    expect(runs.ok).toBeTruthy()
    const feed = await request.get(`${API}/api/v1/render/${slug}/federated-feed`)
    expect(feed.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/connectors`); await expect(page.getByText(/connector|federation/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
