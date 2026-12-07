import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Feedback board accepts ideas and public votes', async ({ request, page }) => {
  const slug = `feedback-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Feedback E2E' }) })).status()).toBe(201)
    const idea = await request.post(`${API}/api/v1/render/${slug}/feedback`, { data: { title: 'E2E idea', description: 'Please add this feature', email: 'visitor@example.test' } })
    expect([200, 201]).toContain(idea.status()); const entry = await idea.json()
    const vote = await request.post(`${API}/api/v1/render/${slug}/feedback/${entry.id}/vote`, { data: {} })
    expect(vote.ok).toBeTruthy()
    const listing = await request.get(`${API}/api/v1/render/${slug}/feedback`)
    expect(listing.ok).toBeTruthy(); expect(JSON.stringify(await listing.json())).toContain('E2E idea')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/feedback`); await expect(page.getByText(/feedback|idea|vote/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
