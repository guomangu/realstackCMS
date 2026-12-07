import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `moderation-${Date.now().toString(36)}`
test('Webform wizard draft edit token and moderation publish flow', async ({ page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Moderation E2E' }) })).status()).toBe(201)
  const entity = await apiFetch(`/api/v1/admin/sites/${temporarySite}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'article', displayName: 'Article', singularName: 'article', pluralName: 'articles', fields: [{ name: 'titre', label: 'Titre', fieldType: 'string' }, { name: 'resume', label: 'Résumé', fieldType: 'text' }] }) })
  expect(entity.status()).toBe(201)
  const uid = `wizard-${Date.now().toString(36)}`
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: 'Wizard moderation', entityUid: 'article', steps: [{ id: 's1', label: 'Identité', fields: ['titre'] }, { id: 's2', label: 'Contenu', fields: ['resume'] }], accessPolicy: { submitRole: 'public', editOwn: true }, moderationEnabled: true, fields: [{ name: 'titre', label: 'Titre', type: 'text', stepId: 's1' }, { name: 'resume', label: 'Résumé', type: 'text', stepId: 's2' }], contentMapping: { enabled: true, mode: 'create', targetStatus: 'published', fields: { titre: 'titre' } } }) })
  expect(form.ok()).toBeTruthy()
  const created = await apiFetch(`/api/v1/forms/${temporarySite}/${uid}/submissions`, { method: 'POST', body: JSON.stringify({ data: { titre: 'Brouillon 1' }, draft: true }) })
  expect(created.status()).toBe(201)
  const draft = await created.json() as { id: string; moderationStatus: string; editToken?: string; targetDocumentId?: string }
  expect(draft.moderationStatus).toBe('draft'); expect(draft.editToken).toBeTruthy(); expect(draft.targetDocumentId).toBeFalsy()
  const path = `/api/v1/forms/${temporarySite}/${uid}/submissions/${draft.id}`
  const denied = await apiFetch(path, { method: 'PATCH', body: JSON.stringify({ data: { titre: 'Modifie 1' }, draft: false }) })
  expect([401, 403]).toContain(denied.status())
  const edited = await apiFetch(path, { method: 'PATCH', headers: { 'x-edit-token': draft.editToken! }, body: JSON.stringify({ data: { titre: 'Modifie 1' }, draft: false }) })
  expect(edited.status()).toBe(200); expect((await edited.json() as { moderationStatus: string }).moderationStatus).toBe('pending')
  const pending = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/${uid}/submissions?moderationStatus=pending`)
  expect(JSON.stringify(await pending.json())).toContain(draft.id)
  const moderation = await apiFetch(`/api/v1/admin/sites/${temporarySite}/submissions/${draft.id}/moderate`, { method: 'POST', body: JSON.stringify({ status: 'published' }) })
  expect(moderation.status()).toBe(200)
  const published = await moderation.json() as { moderationStatus: string; targetDocumentId?: string }
  expect(published.moderationStatus).toBe('published'); expect(published.targetDocumentId).toBeTruthy()
  const publishedList = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms/${uid}/submissions?moderationStatus=published`)
  expect(JSON.stringify(await publishedList.json())).toContain(draft.id)
  expect(JSON.stringify(await (await apiFetch(`/api/v1/cms/${temporarySite}/article`)).json())).toContain('Modifie 1')
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  await page.getByText('Wizard moderation • published').click()
  await expect(page.getByText(/Soumissions|Inbox|Modération/).first()).toBeVisible()
  await expect(page.getByText(/Approuver & publier|Modération/).first()).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
