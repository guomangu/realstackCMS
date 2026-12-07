import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Verifiable certificates can be checked and revoked', async ({ request, page }) => {
  const slug = `certificates-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Certificates E2E' }) })).status()).toBe(201)
    const issued = await apiFetch(`/api/v1/admin/sites/${slug}/certificates`, { method: 'POST', body: JSON.stringify({ recipientName: 'E2E Learner', courseName: 'Testing', email: 'learner@example.test' }) })
    expect(issued.ok).toBeTruthy(); const certificate = await issued.json()
    const verification = await request.get(`${API}/verify/${certificate.code}`)
    expect(verification.ok).toBeTruthy(); expect(JSON.stringify(await verification.json())).toContain('valid')
    const revoked = await apiFetch(`/api/v1/admin/sites/${slug}/certificates/${certificate.id}/revoke`, { method: 'POST', body: '{}' })
    expect(revoked.ok).toBeTruthy()
    const recheck = await request.get(`${API}/verify/${certificate.code}`)
    expect(recheck.ok).toBeTruthy(); expect(JSON.stringify(await recheck.json())).toMatch(/revoked/i)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/certificates`); await expect(page.getByText(/certificate|verification/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
