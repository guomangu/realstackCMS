import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Privacy-first analytics collect anonymous events and render admin analytics', async ({ request, page }) => {
  const slug = `privacy-analytics-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Privacy Analytics E2E' }) })).status()).toBe(201)
    const collect = await request.post(`${API}/api/v1/render/${slug}/collect`, { data: {
      path: '/privacy-test', type: 'pageview', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'launch',
    } })
    expect(collect.status()).toBe(202); expect(await collect.json()).toEqual({ accepted: true })
    const event = await request.post(`${API}/api/v1/render/${slug}/collect`, { data: {
      path: '/privacy-test', type: 'conversion', name: 'signup', utmSource: 'newsletter', utmMedium: 'email', utmCampaign: 'launch',
    } })
    expect(event.status()).toBe(202); expect(await event.json()).toEqual({ accepted: true })
    const popular = await request.get(`${API}/api/v1/render/${slug}/popular-pages`)
    expect(popular.status()).toBe(200)
    const pages = await popular.json()
    expect(JSON.stringify(pages)).toContain('/privacy-test')
    expect(JSON.stringify(pages)).not.toMatch(/(?:@|\b(?:\d{1,3}\.){3}\d{1,3}\b)/)
    const summaryResponse = await apiFetch(`/api/v1/admin/sites/${slug}/analytics/summary?range=7d`)
    expect(summaryResponse.status()).toBe(200)
    const summary = await summaryResponse.json()
    expect(summary.pageviews).toBeGreaterThanOrEqual(1); expect(summary.events).toBeGreaterThanOrEqual(1)
    expect(JSON.stringify(summary)).toContain('launch')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/analytics`)
    await expect(page.getByText(/pageviews/i).first()).toBeVisible()
    await expect(page.getByText(/analytics|campaign|events/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
