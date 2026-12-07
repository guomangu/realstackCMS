import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Global moderation searches and bulk-approves matching form submissions', async ({ page }) => {
  await registerFirstUser(); temporarySite = `moderation-search-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Moderation Search E2E' }) })).status()).toBe(201)
  for (const [uid, value] of [['alpha-form', 'Alpha needle'], ['beta-form', 'Beta value']]) {
    expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: uid, isPublished: true, moderationEnabled: true, fields: [{ name: 'message', type: 'text' }] }) })).ok).toBeTruthy()
    expect((await apiFetch(`/api/v1/forms/${temporarySite}/${uid}/submissions`, { method: 'POST', body: JSON.stringify({ data: { message: value } }) })).status()).toBe(201)
  }
  const search = await apiFetch(`/api/v1/admin/sites/${temporarySite}/submissions?q=Alpha&formUid=alpha-form`)
  expect(search.status()).toBe(200); const results = JSON.stringify(await search.json())
  expect(results).toContain('Alpha needle'); expect(results).not.toContain('Beta value')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = [], bulkStatuses: number[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  page.on('response', r => { if (r.status() >= 400) failures.push(r.url()); if (r.url().includes('/submissions/bulk-moderate')) bulkStatuses.push(r.status()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await page.getByRole('button', { name: 'Afficher la file de modération globale' }).click()
  const searchInput = page.getByPlaceholder(/Rechercher|Filtrer/).first(); await searchInput.fill('Alpha needle')
  await expect(page.getByText('Alpha needle')).toBeVisible(); await expect(page.getByText('Beta value')).toHaveCount(0)
  await page.getByRole('button', { name: 'Tout sélectionner' }).click()
  await page.getByRole('button', { name: 'Approuver la sélection' }).click()
  await expect.poll(() => bulkStatuses.length).toBeGreaterThan(0); expect(bulkStatuses).toContain(200)
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
