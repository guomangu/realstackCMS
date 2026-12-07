import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Onboarding tour progress can be saved and resumed', async ({ page }) => {
  const slug = `onboarding-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Onboarding E2E' }) })).status()).toBe(201)
    const progress = await apiFetch(`/api/v1/admin/sites/${slug}/onboarding/progress`, { method: 'PUT', body: JSON.stringify({ tourId: 'site-setup', completedSteps: ['welcome', 'content'], completed: false }) })
    expect(progress.ok).toBeTruthy()
    const saved = await apiFetch(`/api/v1/admin/sites/${slug}/onboarding/progress`)
    expect(saved.ok).toBeTruthy(); expect(JSON.stringify(await saved.json())).toContain('site-setup')
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/onboarding`); await expect(page.getByText(/onboarding|tour|setup/i).first()).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
