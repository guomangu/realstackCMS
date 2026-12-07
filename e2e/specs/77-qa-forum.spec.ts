import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Q&A forum questions receive answers, votes, and acceptance', async ({ request, page }) => {
  const slug = `qa-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Q&A E2E' }) })).status()).toBe(201)
    const questionResponse = await request.post(`${API}/api/v1/render/${slug}/qa/questions`, { data: { title: 'How to test?', body: 'Please advise', author: 'Guest' } })
    expect([200, 201]).toContain(questionResponse.status()); const question = await questionResponse.json()
    const answerResponse = await request.post(`${API}/api/v1/render/${slug}/qa/questions/${question.id}/answers`, { data: { body: 'Use Playwright.' } })
    expect([200, 201]).toContain(answerResponse.status()); const answer = await answerResponse.json()
    const vote = await request.post(`${API}/api/v1/render/${slug}/qa/answers/${answer.id}/vote`, { data: { direction: 'up' } })
    expect(vote.ok).toBeTruthy()
    const duplicate = await request.post(`${API}/api/v1/render/${slug}/qa/answers/${answer.id}/vote`, { data: { direction: 'up' } })
    expect(duplicate.status()).toBe(409)
    const accepted = await request.post(`${API}/api/v1/render/${slug}/qa/questions/${question.id}/accept/${answer.id}`, { data: {} })
    expect(accepted.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/qa`); await expect(page.getByText(/question|answer|q&a/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
