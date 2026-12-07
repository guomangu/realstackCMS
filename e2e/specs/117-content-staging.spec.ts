import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Content staging captures, compares, and promotes snapshots', async ({ page }) => {
  const slug = `staging-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Staging E2E' }) })).status()).toBe(201)
    const capture = (environment: string) => apiFetch(`/api/v1/admin/sites/${slug}/staging/snapshot`, { method: 'POST', body: JSON.stringify({ environment }) })
    const draftResponse = await capture('draft'), stagingResponse = await capture('staging')
    expect(draftResponse.status()).toBe(201); expect(stagingResponse.status()).toBe(201)
    const draft = await draftResponse.json(), staging = await stagingResponse.json()
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/staging/diff?from=${draft.id}&to=${staging.id}`)).ok).toBeTruthy()
    const promoted = await apiFetch(`/api/v1/admin/sites/${slug}/staging/promote`, { method: 'POST', body: JSON.stringify({ snapshotId: draft.id, targetEnvironment: 'production' }) })
    expect(promoted.status()).toBe(200)
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/staging`); await expect(page.getByText(/Content Staging/i)).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
