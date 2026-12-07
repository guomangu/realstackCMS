import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Directory entries accept reviews and approved ratings are summarized', async ({ request, page }) => {
  const slug = `directory-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Directory E2E' }) })).status()).toBe(201)
    const entryResponse = await apiFetch(`/api/v1/admin/sites/${slug}/directory`, { method: 'POST', body: JSON.stringify({ name: 'E2E Listing', description: 'Directory entry', published: true }) })
    expect(entryResponse.ok).toBeTruthy(); const entry = await entryResponse.json()
    const reviewResponse = await request.post(`${API}/api/v1/render/${slug}/directory/${entry.id}/reviews`, { data: { name: 'Reviewer', rating: 5, text: 'Excellent' } })
    expect([200, 201]).toContain(reviewResponse.status()); const review = await reviewResponse.json()
    const approved = await apiFetch(`/api/v1/admin/sites/${slug}/directory/reviews/${review.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'approved' }) })
    expect(approved.ok).toBeTruthy(); const result = await approved.json()
    expect(result.avgRatingX10 ?? result.entry?.avgRatingX10).toBeGreaterThanOrEqual(50)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/directory`); await expect(page.getByText(/directory|listing|review/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
