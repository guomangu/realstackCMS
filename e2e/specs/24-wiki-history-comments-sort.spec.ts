import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `wiki-history-${Date.now().toString(36)}`
test('Wiki history and comments sort controls render without browser errors', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Wiki History E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).status()).toBe(200)
  const history = await request.get(`${API}/api/v1/render/${temporarySite}/wiki-history/architecture-plateforme`)
  expect(history.status()).toBe(200)
  const historyData = await history.json() as { currentVersion?: unknown; revisions?: unknown[] }
  expect(historyData.currentVersion).toBeTruthy(); expect(Array.isArray(historyData.revisions)).toBe(true)
  expect(JSON.stringify(historyData.revisions)).not.toMatch(/authorEmail|email|password|token/i)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).status()).toBe(200)
  const submitComment = (body: string) => apiFetch(`/api/v1/forms/${temporarySite}/ajouter-commentaire/submissions`, { method: 'POST', body: JSON.stringify({ data: { author: 'QA', body, postSlug: 'bienvenue' } }) })
  expect((await submitComment('Premier commentaire')).ok).toBeTruthy(); expect((await submitComment('Deuxième commentaire')).ok).toBeTruthy()
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/wiki/architecture-plateforme`)
  await expect(page.getByText('Historique du Wiki')).toBeVisible(); await expect(page.getByText('Sommaire du Wiki')).toBeVisible(); await expect(page.getByText('Proposer une édition')).toBeVisible()
  await page.goto(`/s/${temporarySite}/posts/bienvenue`)
  await expect(page.getByText('Plus récents')).toBeVisible(); await expect(page.getByText('Plus anciens')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
