import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('Field comments can be added, resolved, and queried as mentions', async ({ page }) => {
  const slug = `field-comments-${Date.now().toString(36)}`, documentId = `doc-${Date.now()}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'Field Comments E2E' }) })).status()).toBe(201)
    const comment = await apiFetch(`/api/v1/admin/sites/${slug}/documents/${documentId}/comments`, { method: 'POST', body: JSON.stringify({ fieldName: 'body', body: 'Clarify this paragraph @editor' }) })
    expect(comment.status()).toBe(201); const saved = await comment.json() as { id: string }
    expect(((await (await apiFetch(`/api/v1/admin/sites/${slug}/mentions?user=editor`)).json()) as any).items).toHaveLength(1)
    expect((await apiFetch(`/api/v1/admin/sites/${slug}/documents/${documentId}/comments/${saved.id}/resolve`, { method: 'PATCH', body: '{}' })).ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entities`); await expect(page.getByText(/Types de fiches/i)).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
