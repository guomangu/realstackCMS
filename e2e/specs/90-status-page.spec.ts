import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupFeatureSite, openStudioFeature, type FeatureSite } from '../helpers-feature-site'

test('Status components and incidents appear publicly and in Studio', async ({ request, page }) => {
  const slug = `status-${Date.now().toString(36)}`, fixture: FeatureSite = { slug, feature: 'status' }
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  try {
    await loginFirstE2EUser(page)
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Status E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const component = await apiFetch(`/api/v1/admin/sites/${slug}/status/components`, { method: 'POST', body: JSON.stringify({ name: 'API', status: 'operational' }) })
    expect(component.status()).toBe(201)
    const incident = await apiFetch(`/api/v1/admin/sites/${slug}/status/incidents`, { method: 'POST', body: JSON.stringify({ title: 'E2E incident', body: 'API latency after release', status: 'investigating' }) })
    expect(incident.status()).toBe(201)
    const status = await request.get(`${API}/api/v1/render/${slug}/status`)
    expect(status.status()).toBe(200)
    const publicStatus = await status.json() as { status: string; components: { name: string; status: string }[]; incidents: { title: string; status: string }[] }
    expect(publicStatus.status).toBe('degraded')
    expect(publicStatus.components).toContainEqual(expect.objectContaining({ name: 'API', status: 'operational' }))
    expect(publicStatus.incidents).toContainEqual(expect.objectContaining({ title: 'E2E incident', status: 'investigating' }))
    await openStudioFeature(page, slug, 'Page de statut', 'status-page')
    await expect(page.getByRole('heading', { name: 'Page de statut' })).toBeVisible()
    await expect(page.getByText('API · operational', { exact: true })).toBeVisible()
    await expect(page.getByText('E2E incident · investigating', { exact: true })).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await cleanupFeatureSite(fixture) }
})
