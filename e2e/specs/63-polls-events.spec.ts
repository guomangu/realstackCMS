import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Polls reject repeat votes and events accept public RSVPs', async ({ request, page }) => {
  const slug = `poll-events-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Poll Events E2E' }) })).status()).toBe(201)
    const pollResponse = await apiFetch(`/api/v1/admin/sites/${slug}/polls`, { method: 'POST', body: JSON.stringify({ question: 'Favorite color?', options: ['Blue', 'Green'], status: 'published' }) })
    expect(pollResponse.ok).toBeTruthy(); const poll = await pollResponse.json()
    const eventResponse = await apiFetch(`/api/v1/admin/sites/${slug}/events`, { method: 'POST', body: JSON.stringify({ title: 'E2E Event', startsAt: new Date(Date.now() + 86400000).toISOString(), status: 'published' }) })
    expect(eventResponse.ok).toBeTruthy(); const event = await eventResponse.json()
    const vote = await request.post(`${API}/api/v1/render/${slug}/polls/${poll.id}/vote`, { data: { option: 0 } })
    expect(vote.ok).toBeTruthy()
    const duplicate = await request.post(`${API}/api/v1/render/${slug}/polls/${poll.id}/vote`, { data: { option: 0 } })
    expect(duplicate.status()).toBe(409)
    const rsvp = await request.post(`${API}/api/v1/render/${slug}/events/${event.id}/rsvp`, { data: { email: 'attendee@example.test' } })
    expect([200, 201]).toContain(rsvp.status())
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/events`); await expect(page.getByText(/event|poll/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
