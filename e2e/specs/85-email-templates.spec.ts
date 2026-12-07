import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Email templates can be created, previewed, and rendered in studio', async ({ page }) => {
  const slug = `email-templates-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Email Templates E2E' }) })).status()).toBe(201)
    const response = await apiFetch(`/api/v1/admin/sites/${slug}/email-templates`, { method: 'POST', body: JSON.stringify({ name: 'Welcome', subject: 'Hello {{name}}', html: '<p>Welcome {{name}}</p>' }) })
    expect(response.ok).toBeTruthy(); const template = await response.json()
    const preview = await apiFetch(`/api/v1/admin/sites/${slug}/email-templates/${template.id}/preview`, { method: 'POST', body: JSON.stringify({ data: { name: 'Guest' } }) })
    expect(preview.ok).toBeTruthy(); expect(JSON.stringify(await preview.json())).toContain('Guest')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/email-templates`); await expect(page.getByText(/email|template/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
