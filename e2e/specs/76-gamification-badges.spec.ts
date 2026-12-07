import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Gamification awards badges and displays leaderboard points', async ({ request, page }) => {
  const slug = `gamification-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Gamification E2E' }) })).status()).toBe(201)
    const badgeResponse = await apiFetch(`/api/v1/admin/sites/${slug}/gamification/badges`, { method: 'POST', body: JSON.stringify({ name: 'Helpful', points: 25 }) })
    expect(badgeResponse.ok).toBeTruthy(); const badge = await badgeResponse.json()
    const award = await apiFetch(`/api/v1/admin/sites/${slug}/gamification/awards`, { method: 'POST', body: JSON.stringify({ badgeId: badge.id, userId: 'e2e-user' }) })
    expect(award.ok).toBeTruthy()
    const leaderboard = await request.get(`${API}/api/v1/render/${slug}/leaderboard`)
    expect(leaderboard.ok).toBeTruthy(); expect(JSON.stringify(await leaderboard.json())).toContain('25')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/gamification`); await expect(page.getByText(/gamification|badge|leaderboard/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
