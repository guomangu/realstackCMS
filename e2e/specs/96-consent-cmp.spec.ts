import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupFeatureSite, openStudioFeature, type FeatureSite } from '../helpers-feature-site'

test('Consent management stores public preferences and renders configuration in Studio', async ({ request, page }) => {
  const slug = `consent-${Date.now().toString(36)}`, fixture: FeatureSite = { slug, feature: 'consent' }
  const subject = `p62-${slug}`, choice = { necessary: true, analytics: false, marketing: false }
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  try {
    await loginFirstE2EUser(page)
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Consent E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const config = await apiFetch(`/api/v1/admin/sites/${slug}/consent`, { method: 'PUT', body: JSON.stringify({ enabled: true, categories: ['necessary', 'analytics', 'marketing'] }) })
    expect(config.status()).toBe(200)
    const saved = await request.post(`${API}/api/v1/render/${slug}/consent`, { data: { subject, choice } })
    expect(saved.status()).toBe(201)
    const current = await request.get(`${API}/api/v1/render/${slug}/consent`)
    expect(current.status()).toBe(200)
    expect(await current.json()).toMatchObject({ enabled: true, categories: ['necessary', 'analytics', 'marketing'] })
    const records = await apiFetch(`/api/v1/admin/sites/${slug}/consent/records`)
    expect(records.status()).toBe(200)
    expect((await records.json() as { items: { subject: string; choice: Record<string, boolean> }[] }).items)
      .toContainEqual(expect.objectContaining({ subject, choice }))
    await openStudioFeature(page, slug, 'Consentement', 'consent')
    await expect(page.getByRole('heading', { name: 'Gestion du consentement' })).toBeVisible()
    await expect(page.getByText('État : activé · Catégories : necessary, analytics, marketing', { exact: true })).toBeVisible()
    await page.getByPlaceholder('Message de consentement').fill('P62 preferences saved')
    const updated = page.waitForResponse(response => response.url().endsWith(`/api/v1/admin/sites/${slug}/consent`) && response.request().method() === 'PUT')
    await page.getByRole('button', { name: 'Enregistrer les préférences', exact: true }).click()
    expect((await updated).status()).toBe(200)
    const savedConfig = await apiFetch(`/api/v1/admin/sites/${slug}/consent`)
    expect(savedConfig.status()).toBe(200)
    expect(await savedConfig.json()).toMatchObject({ enabled: true, message: 'P62 preferences saved' })
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await cleanupFeatureSite(fixture) }
})
