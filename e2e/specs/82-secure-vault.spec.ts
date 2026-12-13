import { test, expect } from '@playwright/test'
import { API, apiFetch, FIRST_E2E_USER, registerFirstUser, trackPageErrors } from '../helpers'
import { loginAdmin } from '../helpers-p10-photo'

test('Secure vault share links enforce passcodes and download limits', async ({ request, page }) => {
  const slug = `vault-${Date.now().toString(36)}`
  const registration = await registerFirstUser()
  expect([201, 403]).toContain(registration.status)
  if (registration.status === 403) expect(registration.code).toBe('INVITATION_REQUIRED')
  await loginAdmin(page, FIRST_E2E_USER.email, FIRST_E2E_USER.password)
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Vault E2E' }) })).status()).toBe(201)
    const invalidToken = `missing-${slug}`
    for (let attempt = 0; attempt < 121; attempt++) {
      const response = await request.post(`${API}/api/v1/render/${slug}/vault/${invalidToken}/access`, { data: { passcode: '2468' } })
      expect(response.status(), `public request ${attempt + 1} should reach vault validation`).toBe(403)
      expect(await response.json()).toMatchObject({ error: { code: 'VAULT_ACCESS_DENIED' } })
    }
    const token = `p45-${slug}`
    const linkResponse = await apiFetch(`/api/v1/admin/sites/${slug}/vault`, { method: 'POST', body: JSON.stringify({ token, title: 'Protected file', targetUrl: 'https://example.test/file.pdf', passcode: '2468', maxDownloads: 1 }) })
    expect(linkResponse.status()).toBe(201)
    const download = await request.post(`${API}/api/v1/render/${slug}/vault/${token}/access`, { data: { passcode: '2468' } })
    expect(download.status()).toBe(200)
    const rejected = await request.post(`${API}/api/v1/render/${slug}/vault/${token}/access`, { data: { passcode: '2468' } })
    expect(rejected.status()).toBe(403)
    const details = await apiFetch(`/api/v1/admin/sites/${slug}/vault`)
    const vault = await details.json() as { items: Array<{ token: string; downloads: number }> }
    expect(vault.items.find(item => item.token === token)?.downloads).toBe(1)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/vault`); await expect(page.getByText('Coffre sécurisé').first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
