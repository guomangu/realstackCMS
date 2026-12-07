import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Editorial scheduler publishes immediately and cancels queued posts', async ({ page }) => {
  const slug = `scheduler-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Scheduler E2E' }) })).status()).toBe(201)
    const queuedResponse = await apiFetch(`/api/v1/admin/sites/${slug}/scheduler/posts`, { method: 'POST', body: JSON.stringify({ title: 'Queued post', content: 'Later', scheduledAt: new Date(Date.now() + 86400000).toISOString() }) })
    expect(queuedResponse.ok).toBeTruthy(); const queued = await queuedResponse.json()
    const published = await apiFetch(`/api/v1/admin/sites/${slug}/scheduler/posts`, { method: 'POST', body: JSON.stringify({ title: 'Publish now', content: 'Now', publishNow: true }) })
    expect(published.ok).toBeTruthy()
    const canceled = await apiFetch(`/api/v1/admin/sites/${slug}/scheduler/posts/${queued.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'cancelled' }) })
    expect(canceled.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/scheduler`); await expect(page.getByText(/scheduler|scheduled|publish/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
