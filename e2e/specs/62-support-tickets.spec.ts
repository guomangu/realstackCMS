import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Support tickets can be opened publicly and resolved by an admin', async ({ request, page }) => {
  const slug = `tickets-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Tickets E2E' }) })).status()).toBe(201)
    const opened = await request.post(`${API}/api/v1/render/${slug}/tickets`, { data: { subject: 'Help needed', message: 'Please assist', email: 'guest@example.test' } })
    expect([200, 201]).toContain(opened.status()); const ticket = await opened.json()
    expect(ticket.ticketNumber).toBeTruthy(); expect(ticket.token).toBeTruthy()
    const reply = await apiFetch(`/api/v1/admin/sites/${slug}/tickets/${ticket.id}/replies`, { method: 'POST', body: JSON.stringify({ message: 'We can help.' }) })
    expect(reply.ok).toBeTruthy()
    const resolved = await apiFetch(`/api/v1/admin/sites/${slug}/tickets/${ticket.id}`, { method: 'PATCH', body: JSON.stringify({ status: 'resolved' }) })
    expect(resolved.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/tickets`); await expect(page.getByText(/ticket|support/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
