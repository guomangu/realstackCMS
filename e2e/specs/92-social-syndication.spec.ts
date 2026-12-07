import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Social syndication schedules and publishes posts to a public feed', async ({ request, page }) => {
  const slug = `social-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Social E2E' }) })).status()).toBe(201)
    const channel = await apiFetch(`/api/v1/admin/sites/${slug}/social/channels`, { method: 'POST', body: JSON.stringify({ name: 'E2E channel', platform: 'rss', enabled: true }) })
    expect(channel.ok).toBeTruthy(); const destination = await channel.json()
    const queued = await apiFetch(`/api/v1/admin/sites/${slug}/social/posts`, { method: 'POST', body: JSON.stringify({ channelId: destination.id, content: 'Scheduled post', scheduledAt: new Date(Date.now() + 86400000).toISOString() }) })
    expect(queued.ok).toBeTruthy()
    const published = await apiFetch(`/api/v1/admin/sites/${slug}/social/posts`, { method: 'POST', body: JSON.stringify({ channelId: destination.id, content: 'Published now', publishNow: true }) })
    expect(published.ok).toBeTruthy()
    const feed = await request.get(`${API}/api/v1/render/${slug}/social/feed`)
    expect(feed.ok).toBeTruthy(); expect(await feed.text()).toContain('Published now')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/social`); await expect(page.getByText(/social|channel|post/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
