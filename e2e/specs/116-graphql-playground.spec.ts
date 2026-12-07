import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

test('GraphQL playground executes and persists site queries', async ({ page }) => {
  const slug = `graphql-${Date.now().toString(36)}`
  await registerFirstUser()
  try {
    expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'GraphQL E2E' }) })).status()).toBe(201)
    const query = '{ articles { id } }'
    const response = await apiFetch(`/api/v1/graphql/${slug}`, { method: 'POST', body: JSON.stringify({ query }) })
    expect(response.ok).toBeTruthy(); expect((await response.json()).data).toBeTruthy()
    const saved = await apiFetch(`/api/v1/admin/sites/${slug}/persisted-queries`, { method: 'POST', body: JSON.stringify({ query, name: 'Articles' }) })
    expect(saved.status()).toBe(201)
    const savedQuery = await saved.json()
    const lookup = await apiFetch(`/api/v1/graphql/${slug}`, { method: 'POST', body: JSON.stringify({ extensions: { persistedQuery: { sha256Hash: savedQuery.hash } } }) })
    expect(lookup.ok).toBeTruthy()
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/graphql`); await expect(page.getByText(/Headless GraphQL/i)).toBeVisible()
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { await apiFetch(`/api/v1/admin/sites/${slug}`, { method: 'DELETE' }) }
})
