import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Wiki published diff, revision rollback and hashtag search', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `wiki-diff-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Wiki Diff E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const created = await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Architecture plateforme', body: 'Version un' }, slug: 'architecture-plateforme', status: 'published' }) })
  expect(created.ok).toBeTruthy(); const doc = await created.json() as { id: string }
  await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page/${doc.id}`, { method: 'PATCH', body: JSON.stringify({ data: { title: 'Architecture plateforme', body: 'Version deux avec détail' } }) })
  await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page/${doc.id}/publish`, { method: 'POST', body: '{}' })
  const historyRes = await request.get(`${API}/api/v1/render/${temporarySite}/wiki-history/architecture-plateforme?includeDiff=1`)
  expect(historyRes.status()).toBe(200)
  const history = await historyRes.json() as { revisions?: { version: number; status?: string }[]; diff?: unknown }
  expect(history.revisions?.filter(r => !r.status || r.status === 'published').length ?? 0).toBeGreaterThanOrEqual(2)
  expect(history.diff).toBeTruthy()
  const revisions = history.revisions ?? [], previous = revisions[revisions.length - 2]
  expect(previous).toBeTruthy()
  const rollback = await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page/${doc.id}/revisions/${previous.version}/rollback`, { method: 'POST', body: '{}' })
  expect(rollback.ok).toBeTruthy(); expect(JSON.stringify(await rollback.json())).toContain('Version un')
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const post = await apiFetch(`/api/v1/forms/${temporarySite}/publier-post/submissions`, { method: 'POST', body: JSON.stringify({ data: { title: 'Guide', body: '#architecture #guide' } }) })
  expect(post.ok).toBeTruthy()
  const search = await request.get(`${API}/api/v1/render/${temporarySite}/search?tag=architecture`)
  expect(search.status()).toBe(200); expect(await search.text()).toContain('Guide')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/wiki/architecture-plateforme`)
  const expand = page.getByRole('button', { name: 'Voir les changements' }); await expect(expand).toBeVisible(); await expand.click()
  await page.goto(`/s/${temporarySite}/`); const searchBox = page.getByPlaceholder('Rechercher sur le site…')
  await searchBox.fill('#architecture'); await searchBox.press('Enter'); await expect(page.getByText('Guide')).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
