import { test, expect } from '@playwright/test'
import { API, apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => { if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' }); temporarySite = '' })
test('Live Canvas variables and global moderation queue approval', async ({ request, page }) => {
  await registerFirstUser(); temporarySite = `live-vars-${Date.now().toString(36)}`
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Live Vars E2E' }) })).status()).toBe(201)
  expect((await apiFetch(`/api/v1/admin/sites/${temporarySite}/theme`, { method: 'PATCH', body: JSON.stringify({ variables: { customVars: { slogan: 'Plateforme Ouverte' } } }) })).ok).toBeTruthy()
  const home = await apiFetch(`/api/v1/admin/sites/${temporarySite}/pages`, { method: 'POST', body: JSON.stringify({ slug: 'home', path: '/', title: 'Accueil', status: 'published', tree: [{ type: 'ui.heading_text', props: { text: '{{var.slogan}}' } }] }) })
  expect(home.ok).toBeTruthy()
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid: 'review', name: 'Review', isPublished: true, moderationEnabled: true, fields: [{ name: 'message', type: 'text', required: true }] }) })
  expect(form.ok).toBeTruthy()
  const submission = await apiFetch(`/api/v1/forms/${temporarySite}/review/submissions`, { method: 'POST', body: JSON.stringify({ data: { message: 'Please review' } }) })
  expect(submission.ok).toBeTruthy(); const submitted = await submission.json() as { id: string; moderationStatus: string }
  expect(submitted.moderationStatus).toBe('pending')
  const queue = await apiFetch(`/api/v1/admin/sites/${temporarySite}/submissions?moderationStatus=pending`)
  expect(queue.status()).toBe(200); expect(JSON.stringify(await queue.json())).toContain(submitted.id)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto(`/s/${temporarySite}/`); await expect(page.getByText('Plateforme Ouverte')).toBeVisible()
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await expect(page.getByText('File de modération globale')).toBeVisible()
  await page.getByRole('button', { name: /Approuver/ }).first().click()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
