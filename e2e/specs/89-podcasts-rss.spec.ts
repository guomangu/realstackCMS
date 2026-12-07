import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Podcast episodes publish through a public RSS feed', async ({ request, page }) => {
  const slug = `podcasts-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Podcasts E2E' }) })).status()).toBe(201)
    const podcast = await apiFetch(`/api/v1/admin/sites/${slug}/podcasts`, { method: 'POST', body: JSON.stringify({ title: 'E2E Podcast', description: 'Test show', published: true }) })
    expect(podcast.ok).toBeTruthy(); const show = await podcast.json()
    const episode = await apiFetch(`/api/v1/admin/sites/${slug}/podcasts/${show.id}/episodes`, { method: 'POST', body: JSON.stringify({ title: 'Episode One', audioUrl: 'https://example.test/episode.mp3', published: true }) })
    expect(episode.ok).toBeTruthy()
    const feed = await request.get(`${API}/api/v1/render/${slug}/podcasts/${show.id}/rss`)
    expect(feed.ok).toBeTruthy(); expect(await feed.text()).toContain('Episode One')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/podcasts`); await expect(page.getByText(/podcast|episode/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
