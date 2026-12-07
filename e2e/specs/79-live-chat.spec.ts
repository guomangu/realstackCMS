import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Live chat rooms accept messages until closed', async ({ request, page }) => {
  const slug = `live-chat-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Live Chat E2E' }) })).status()).toBe(201)
    const roomResponse = await apiFetch(`/api/v1/admin/sites/${slug}/chat/rooms`, { method: 'POST', body: JSON.stringify({ name: 'E2E room', isOpen: true }) })
    expect(roomResponse.ok).toBeTruthy(); const room = await roomResponse.json()
    const message = await request.post(`${API}/api/v1/render/${slug}/chat/rooms/${room.id}/messages`, { data: { name: 'Guest', message: 'Hello!' } })
    expect([200, 201]).toContain(message.status())
    const closed = await apiFetch(`/api/v1/admin/sites/${slug}/chat/rooms/${room.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'closed', isOpen: false }) })
    expect(closed.ok).toBeTruthy()
    const rejected = await request.post(`${API}/api/v1/render/${slug}/chat/rooms/${room.id}/messages`, { data: { name: 'Guest', message: 'Again' } })
    expect([400, 403, 409]).toContain(rejected.status())
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/chat`); await expect(page.getByText(/chat|room/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
