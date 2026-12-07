import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('NPS surveys collect public responses and calculate a score', async ({ request, page }) => {
  const slug = `nps-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'NPS E2E' }) })).status()).toBe(201)
    const surveyResponse = await apiFetch(`/api/v1/admin/sites/${slug}/surveys`, { method: 'POST', body: JSON.stringify({ name: 'E2E NPS', type: 'nps', question: 'Recommend us?', published: true }) })
    expect(surveyResponse.ok).toBeTruthy(); const survey = await surveyResponse.json()
    const response = await request.post(`${API}/api/v1/render/${slug}/surveys/${survey.id}/responses`, { data: { score: 10, email: 'respondent@example.test' } })
    expect([200, 201]).toContain(response.status())
    const score = await apiFetch(`/api/v1/admin/sites/${slug}/surveys/${survey.id}/nps`)
    expect(score.ok).toBeTruthy(); expect((await score.json()).nps).toBeGreaterThanOrEqual(0)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/surveys`); await expect(page.getByText(/survey|nps|response/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
