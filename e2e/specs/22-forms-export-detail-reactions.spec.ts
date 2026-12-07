import { test, expect } from '@playwright/test'
import { API, TOKEN, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `forms-reactions-${Date.now().toString(36)}`
test('Social form CSV export sanitization, detail reactions and comment embed', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Forms Reactions E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/recipes/social-community/apply`, { method: 'POST', body: '{}' })).status()).toBe(200)
  const submitted = await apiFetch(`/api/v1/forms/${temporarySite}/publier-post/submissions`, { method: 'POST', body: JSON.stringify({ data: { title: '=SUM(1,2)', body: 'Corps safe' } }) })
  expect(submitted.ok).toBeTruthy()
  const csv = await fetch(`${API}/api/v1/admin/sites/${temporarySite}/forms/publier-post/submissions/export?format=csv`, { headers: { authorization: `Bearer ${TOKEN}` } })
  expect(csv.status).toBe(200); expect(csv.headers.get('content-type')).toContain('text/csv')
  const csvBody = await csv.text(); expect(csvBody).toContain('SUM(1,2)'); expect(csvBody).toMatch(/(?:'=SUM\(1,2\)|\t=SUM\(1,2\)|"'=SUM\(1,2\))/)
  const resolved = await (await request.get(`${API}/api/v1/render/${temporarySite}/resolve?path=/posts/bienvenue`)).json() as { resolvedTree?: unknown }
  const tree = JSON.stringify(resolved.resolvedTree)
  expect(tree).toContain('ui.reaction_bar'); expect(tree).toMatch(/"docId":"[^"]+"/); expect(tree).toContain('ui.form_embed'); expect(tree).toContain('ajouter-commentaire')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/posts/bienvenue`)
  await expect(page.getByRole('button', { name: /👍 J'aime/ })).toBeVisible(); await expect(page.getByText('Ajouter un commentaire')).toBeVisible()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await expect(page.getByRole('button', { name: 'Exporter CSV' })).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})

