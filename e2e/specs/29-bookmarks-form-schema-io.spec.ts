import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Visitor bookmarks and form schema export/import clone', async ({ page }) => {
  await registerFirstUser(); temporarySite = `bookmarks-io-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Bookmarks IO E2E' }) })).status()).toBe(201)
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'contact', name: 'Contact', isPublished: true, fields: [{ name: 'email', type: 'email', required: true }, { name: 'message', type: 'textarea' }] }) })
  expect(form.ok).toBeTruthy()
  const visitorRes = await apiFetch(`/api/v1/public/${temporarySite}/auth/register`, { method: 'POST', body: JSON.stringify({ email: `member-${temporarySite}@test.io`, password: 'Visitor-Secret-123', displayName: 'Member' }) })
  const visitor = await visitorRes.json() as { jwt: string }, auth = { authorization: `Bearer ${visitor.jwt}` }
  const saved = await apiFetch(`/api/v1/public/${temporarySite}/bookmarks`, { method: 'POST', headers: auth, body: JSON.stringify({ url: `/s/${temporarySite}/` }) })
  expect(saved.ok).toBeTruthy()
  const bookmark = await saved.json() as { id?: string; bookmark?: { id?: string } }, bookmarkId = bookmark.id ?? bookmark.bookmark?.id
  const listed = await apiFetch(`/api/v1/public/${temporarySite}/bookmarks`, { headers: auth })
  expect(listed.ok).toBeTruthy(); expect(JSON.stringify(await listed.json())).toContain(`/s/${temporarySite}/`)
  const removed = await apiFetch(`/api/v1/public/${temporarySite}/bookmarks/${bookmarkId}`, { method: 'DELETE', headers: auth })
  expect(removed.ok).toBeTruthy()
  const exported = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/contact/export`)
  expect(exported.ok).toBeTruthy(); const schema = await exported.json() as Record<string, unknown>
  const imported = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/import`, { method: 'POST', body: JSON.stringify({ uid: 'contact-copy', schema }) })
  expect(imported.ok).toBeTruthy(); expect(JSON.stringify(await imported.json())).toContain('contact-copy')
  const errors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') errors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/compte`)
  await expect(page.getByText('Mes favoris')).toBeVisible()
  expect(errors).toEqual([]); expect(failures).toEqual([])
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await expect(page.getByText('contact-copy')).toBeVisible()
  expect(errors).toEqual([]); expect(failures).toEqual([])
})
