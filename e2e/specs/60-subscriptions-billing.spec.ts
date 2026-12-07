import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Subscriptions create invoices, cancel, and render in studio', async ({ request, page }) => {
  const slug = `subscription-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Subscriptions E2E' }) })).status()).toBe(201)
    const planResponse = await apiFetch(`/api/v1/admin/sites/${slug}/subscriptions/plans`, { method: 'POST', body: JSON.stringify({ name: 'Pro', priceCents: 1200, interval: 'month', isActive: true }) })
    expect(planResponse.ok).toBeTruthy(); const plan = await planResponse.json()
    const subscriptionResponse = await request.post(`${API}/api/v1/render/${slug}/subscriptions`, { data: { planId: plan.id, email: 'subscriber@example.test' } })
    expect([200, 201]).toContain(subscriptionResponse.status()); const subscription = await subscriptionResponse.json()
    const invoices = await apiFetch(`/api/v1/admin/sites/${slug}/subscriptions/invoices`)
    expect(invoices.ok).toBeTruthy(); expect(JSON.stringify(await invoices.json())).toContain(subscription.id)
    const canceled = await request.post(`${API}/api/v1/render/${slug}/subscriptions/${subscription.id}/cancel`, { data: { token: subscription.cancellationToken } })
    expect(canceled.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/subscriptions`); await expect(page.getByText(/subscription|plan/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
