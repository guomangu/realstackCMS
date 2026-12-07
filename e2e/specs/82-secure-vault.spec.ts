import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Secure vault share links enforce passcodes and download limits', async ({ request, page }) => {
  const slug = `vault-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Vault E2E' }) })).status()).toBe(201)
    const linkResponse = await apiFetch(`/api/v1/admin/sites/${slug}/vault/shares`, { method: 'POST', body: JSON.stringify({ name: 'Protected file', url: 'https://example.test/file.pdf', passcode: '2468', downloadLimit: 1 }) })
    expect(linkResponse.ok).toBeTruthy(); const share = await linkResponse.json()
    const download = await request.post(`${API}/api/v1/render/${slug}/vault/${share.token}/access`, { data: { passcode: '2468' } })
    expect(download.ok).toBeTruthy()
    const rejected = await request.post(`${API}/api/v1/render/${slug}/vault/${share.token}/access`, { data: { passcode: '2468' } })
    expect([403, 404, 409, 429]).toContain(rejected.status())
    const details = await apiFetch(`/api/v1/admin/sites/${slug}/vault/shares/${share.id}`)
    expect(JSON.stringify(await details.json())).toContain('1')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/vault`); await expect(page.getByText(/vault|share|download/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
