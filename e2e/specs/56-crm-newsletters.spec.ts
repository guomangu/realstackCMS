import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('CRM newsletter subscriptions, campaigns, and unsubscribe flow', async ({ request, page }) => {
  const slug = `crm-news-${Date.now().toString(36)}`, email = `subscriber-${Date.now()}@example.test`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'CRM Newsletter E2E' }) })).status()).toBe(201)
    const subscription = await request.post(`${API}/api/v1/render/${slug}/newsletter/subscribe`, { data: { email, tags: ['weekly', 'e2e'] } })
    expect([200, 201]).toContain(subscription.status())
    const subscribed = await subscription.json()
    expect(subscribed.subscribed).toBe(true); expect(subscribed.unsubscribeToken).toBeTruthy()
    const contactsResponse = await apiFetch(`/api/v1/admin/sites/${slug}/crm/contacts`)
    expect(contactsResponse.status()).toBe(200); expect(JSON.stringify(await contactsResponse.json())).toContain(email)
    const campaignResponse = await apiFetch(`/api/v1/admin/sites/${slug}/crm/campaigns`, { method: 'POST', body: JSON.stringify({
      name: 'Weekly E2E', subject: 'Weekly update', content: 'Hello subscriber', segment: { tags: ['weekly'] },
    }) })
    expect(campaignResponse.ok).toBeTruthy()
    const campaign = await campaignResponse.json()
    const sent = await apiFetch(`/api/v1/admin/sites/${slug}/crm/campaigns/${campaign.id}/send`, { method: 'POST', body: '{}' })
    expect(sent.ok).toBeTruthy()
    const unsubscribe = await request.get(`${API}/api/v1/render/${slug}/newsletter/unsubscribe?token=${encodeURIComponent(subscribed.unsubscribeToken)}`)
    expect(unsubscribe.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/crm`)
    await expect(page.getByText(/crm|contact|campaign/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
