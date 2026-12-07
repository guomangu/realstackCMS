import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Author profile aggregates published content and comment author links', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `author-profile-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Author Profile E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/wiki-knowledge/apply`, { method: 'POST', body: '{}' })).ok).toBeTruthy()
  const published = await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Alice published post', body: 'Alice content', author: 'alice', likes: 7 }, slug: 'alice-published', status: 'published' }) })
  expect(published.ok).toBeTruthy()
  await apiFetch(`/api/v1/cms/${temporarySite}/post`, { method: 'POST', body: JSON.stringify({ data: { title: 'Alice draft only', body: 'Hidden draft', author: 'alice' }, slug: 'alice-draft', status: 'draft' }) })
  await apiFetch(`/api/v1/cms/${temporarySite}/wiki-page`, { method: 'POST', body: JSON.stringify({ data: { title: 'Alice wiki entry', body: 'Published wiki', author: 'alice' }, slug: 'alice-wiki', status: 'published' }) })
  const visitor = await apiFetch(`/api/v1/public/${temporarySite}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `alice-${temporarySite}@test.io`, handle: 'alice', password: 'Visitor-Secret-123', displayName: 'alice' }) })
  const auth = await visitor.json() as { jwt: string }
  await apiFetch(`/api/v1/forms/${temporarySite}/ajouter-commentaire/submissions`, { method: 'POST', headers: { authorization: `Bearer ${auth.jwt}` }, body: JSON.stringify({ data: { author: 'alice', body: 'Comment from Alice', postSlug: 'bienvenue' } }) })
  const author = await request.get(`${API}/api/v1/render/${temporarySite}/authors/alice`)
  expect(author.status()).toBe(200); const profile = await author.text()
  expect(profile).toContain('Alice published post'); expect(profile).toContain('Alice wiki entry'); expect(profile).not.toContain('Alice draft only')
  expect(profile).toMatch(/contributionCount|totalContributions|contributions/); expect(profile).toMatch(/totalLikes|likes/)
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) })
  await page.goto(`/s/${temporarySite}/membre/alice`)
  await expect(page.getByText('Alice published post')).toBeVisible(); await expect(page.getByText('Alice draft only')).toHaveCount(0)
  await expect(page.getByText(/\d+ contributions?/i)).toBeVisible(); await expect(page.getByText(/\d+ likes?/i)).toBeVisible()
  await page.goto(`/s/${temporarySite}/posts/bienvenue`)
  const authorLink = page.getByRole('link', { name: 'alice' }).first()
  await expect(authorLink).toHaveAttribute('href', `/s/${temporarySite}/membre/alice`)
  await authorLink.click(); await expect(page).toHaveURL(new RegExp(`/s/${temporarySite}/membre/alice`))
  expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
