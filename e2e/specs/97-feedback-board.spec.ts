import { test, expect } from '@playwright/test'
import { API, apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupFeatureSite, openStudioFeature, type FeatureSite } from '../helpers-feature-site'

test('Feedback board accepts ideas and public votes', async ({ request, page }) => {
  const slug = `feedback-${Date.now().toString(36)}`, fixture: FeatureSite = { slug, feature: 'feedback' }
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  try {
    await loginFirstE2EUser(page)
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Feedback E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const idea = await request.post(`${API}/api/v1/render/${slug}/feedback`, { data: { title: 'E2E idea', description: 'Please add this feature' } })
    expect(idea.status()).toBe(201); const entry = await idea.json() as { id: string }
    const vote = await request.post(`${API}/api/v1/render/${slug}/feedback/${entry.id}/vote`, { data: {} })
    expect(vote.status()).toBe(200); expect(await vote.json()).toMatchObject({ voted: true })
    const listing = await request.get(`${API}/api/v1/render/${slug}/feedback`)
    expect(listing.status()).toBe(200)
    const publicItems = (await listing.json() as { items: { id: string; title: string; votes: number }[] }).items
    expect(publicItems).toContainEqual(expect.objectContaining({ id: entry.id, title: 'E2E idea', votes: 1 }))
    await openStudioFeature(page, slug, 'Avis', 'feedback')
    await expect(page.getByRole('heading', { name: 'Commentaires et votes' })).toBeVisible()
    const ideaButton = page.getByRole('button', { name: 'E2E idea · 1 votes · open (planifier)', exact: true })
    await expect(ideaButton).toBeVisible()
    const planned = page.waitForResponse(response => response.url().endsWith(`/api/v1/admin/sites/${slug}/feedback/${entry.id}`) && response.request().method() === 'PATCH')
    await ideaButton.click(); expect((await planned).status()).toBe(200)
    await expect(page.getByRole('button', { name: 'E2E idea · 1 votes · planned (planifier)', exact: true })).toBeVisible()
    const adminItems = await apiFetch(`/api/v1/admin/sites/${slug}/feedback`)
    expect(adminItems.status()).toBe(200)
    expect((await adminItems.json() as { items: { id: string; status: string; votes: number }[] }).items)
      .toContainEqual(expect.objectContaining({ id: entry.id, status: 'planned', votes: 1 }))
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await cleanupFeatureSite(fixture) }
})
