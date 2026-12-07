import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('E-signature requests can be signed publicly', async ({ request, page }) => {
  const slug = `esign-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'E-signatures E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/esignatures`, { method: 'POST', body: JSON.stringify({ title: 'E2E Agreement', document: 'Terms', signerEmail: 'signer@example.test' }) })
    expect(response.ok).toBeTruthy(); const requestData = await response.json()
    const signed = await request.post(`${API}/api/v1/render/${slug}/esignatures/${requestData.token}/sign`, { data: { name: 'E2E Signer', accepted: true } })
    expect(signed.ok).toBeTruthy()
    const details = await apiFetch(`/api/v1/admin/sites/${slug}/esignatures/${requestData.id}`)
    expect(details.ok).toBeTruthy(); expect(JSON.stringify(await details.json())).toMatch(/signed/i)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/esignatures`); await expect(page.getByText(/signature|agreement/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
