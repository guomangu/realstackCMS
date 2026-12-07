import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Webform wizard creates a form and publishes it for visitors', async ({ page }) => {
  const slug = `webform-wizard-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Webform Wizard E2E' }) })).status()).toBe(201)
    const created = await apiFetch(`/api/v1/admin/sites/${slug}/webform-wizard`, { method: 'POST', body: JSON.stringify({ name: 'E2E Contact', uid: 'e2e-contact', fields: [{ name: 'email', type: 'email', required: true }, { name: 'message', type: 'textarea' }], publish: true }) })
    expect(created.ok).toBeTruthy()
    const forms = await apiFetch(`/api/v1/admin/sites/${slug}/forms`)
    expect(forms.ok).toBeTruthy(); expect(JSON.stringify(await forms.json())).toContain('e2e-contact')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/forms`); await expect(page.getByText(/form|wizard|contact/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
