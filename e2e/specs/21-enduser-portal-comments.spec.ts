import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `portal-comments-${Date.now().toString(36)}`
test('End-user portal submissions, visitor auth and bulk moderation', async ({ page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Portal Comments E2E' }) })).status()).toBe(201)
  const recipe = await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })
  expect(recipe.status()).toBe(200)
  const registration = await apiFetch(`/api/v1/public/${temporarySite}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `visitor-${temporarySite}@test.io`, password: 'Visitor-Secret-123', displayName: 'E2E Visitor' }) })
  expect(registration.status()).toBe(201)
  const auth = await registration.json() as { jwt: string }, headers = { authorization: `Bearer ${auth.jwt}` }
  const submit = () => apiFetch(`/api/v1/forms/${temporarySite}/publier-post/submissions`, { method: 'POST', headers, body: JSON.stringify({ data: { title: 'Post visiteur', body: 'Contenu de test' } }) })
  const first = await submit(), second = await submit()
  expect(first.ok).toBeTruthy(); expect(second.ok).toBeTruthy()
  const firstEntry = await first.json() as { id: string }, secondEntry = await second.json() as { id: string }
  const listed = await apiFetch(`/api/v1/public/${temporarySite}/submissions`, { headers })
  const rows = await listed.json() as { items?: { id: string }[]; submissions?: { id: string }[] }
  const entries = rows.items ?? rows.submissions ?? []
  expect(entries).toHaveLength(2)
  const updated = await apiFetch(`/api/v1/forms/${temporarySite}/publier-post/submissions/${firstEntry.id}`, { method: 'PATCH', headers, body: JSON.stringify({ data: { title: 'Post modifié', body: 'Contenu modifié' } }) })
  expect(updated.ok).toBeTruthy()
  const moderated = await apiFetch(`/api/v1/admin/sites/${temporarySite}/submissions/bulk-moderate`, { method: 'POST', body: JSON.stringify({ ids: [firstEntry.id, secondEntry.id], status: 'published' }) })
  expect(moderated.status()).toBe(200); expect((await moderated.json() as { updatedCount: number }).updatedCount).toBe(2)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/compte`)
  await expect(page.getByText('Connexion visiteur')).toBeVisible(); await expect(page.getByText('Créer un compte visiteur')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
