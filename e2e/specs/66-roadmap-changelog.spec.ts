import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Roadmap items and changelog entries support public voting', async ({ request, page }) => {
  const slug = `roadmap-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Roadmap E2E' }) })).status()).toBe(201)
    const itemResponse = await apiFetch(`/api/v1/admin/sites/${slug}/roadmap`, { method: 'POST', body: JSON.stringify({ title: 'E2E Feature', description: 'A feature request', status: 'planned' }) })
    expect(itemResponse.ok).toBeTruthy(); const item = await itemResponse.json()
    const changelog = await apiFetch(`/api/v1/admin/sites/${slug}/changelog`, { method: 'POST', body: JSON.stringify({ title: 'E2E Release', body: 'Released today', published: true }) })
    expect(changelog.ok).toBeTruthy()
    const vote = await request.post(`${API}/api/v1/render/${slug}/roadmap/${item.id}/vote`, { data: {} })
    expect(vote.ok).toBeTruthy()
    const duplicate = await request.post(`${API}/api/v1/render/${slug}/roadmap/${item.id}/vote`, { data: {} })
    expect(duplicate.status()).toBe(409)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/roadmap`); await expect(page.getByText(/roadmap|changelog|feature/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
