import { test, expect } from '@playwright/test'
import { apiFetch, registerFirstUser, trackPageErrors } from '../helpers'

let temporarySite = ''
test.afterEach(async () => {
  if (temporarySite) await apiFetch(`/api/v1/admin/sites/${temporarySite}`, { method: 'DELETE' })
  temporarySite = ''
})
const newSlug = () => `webform-${Date.now().toString(36)}`
test('Webform conditional validation, computed mapping and Studio builder', async ({ page }) => {
  await registerFirstUser(); temporarySite = newSlug()
  expect((await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug: temporarySite, name: 'Webform E2E' }) })).status()).toBe(201)
  const entity = await apiFetch(`/api/v1/admin/sites/${temporarySite}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'devis', displayName: 'Devis', singularName: 'devis', pluralName: 'devis', fields: [{ name: 'titre', label: 'Titre', fieldType: 'string' }, { name: 'total', label: 'Total', fieldType: 'number' }] }) })
  expect(entity.status()).toBe(201)
  const uid = `quote-${Date.now().toString(36)}`
  const form = await apiFetch(`/api/v1/admin/sites/${temporarySite}/forms`, { method: 'POST', body: JSON.stringify({ uid, name: 'Demande de devis', entityUid: 'devis', fields: [{ name: 'client', label: 'Client', type: 'text' }, { name: 'quantite', label: 'Quantité', type: 'number', required: true }, { name: 'prix', label: 'Prix', type: 'number', required: true }, { name: 'note_vip', label: 'Note VIP', type: 'text', showIf: { field: 'quantite', op: 'gt', value: 5 }, requiredIf: { field: 'quantite', op: 'gt', value: 5 } }, { name: 'lignes', label: 'Lignes', type: 'repeater' }, { name: 'total_calc', label: 'Total calculé', type: 'computed', formula: 'quantite * prix' }], contentMapping: { enabled: true, mode: 'create', entityUid: 'devis', targetStatus: 'published', fields: { client: 'titre', total_calc: { entityField: 'total', source: 'computed' } } } }) })
  expect(form.ok).toBeTruthy()
  const submit = (data: Record<string, unknown>) => apiFetch(`/api/v1/forms/${temporarySite}/${uid}/submissions`, { method: 'POST', body: JSON.stringify({ data }) })
  expect((await submit({ client: 'QA', quantite: 6, prix: 10 })).status()).toBe(400)
  const valid = await submit({ client: 'QA client', quantite: 6, prix: 10, note_vip: 'VIP note', total_calc: 9999 })
  expect(valid.ok).toBeTruthy()
  const result = await valid.json() as { computed?: { total_calc?: number }; targetDocumentId?: string }
  expect(result.computed?.total_calc).toBe(60); expect(result.targetDocumentId).toBeTruthy()
  const docs = await apiFetch(`/api/v1/cms/${temporarySite}/devis`), documents = await docs.json()
  expect(JSON.stringify(documents)).toContain(result.targetDocumentId)
  const errors = trackPageErrors(page), consoleErrors: string[] = [], failures: string[] = []
  page.on('console', m => { if (m.type() === 'error') consoleErrors.push(m.text()) }); page.on('response', r => { if (r.status() >= 400) failures.push(r.url()) })
  await page.goto('/login'); await page.getByPlaceholder('vous@exemple.com').fill('e2e@realstack.test'); await page.getByPlaceholder('••••••••').fill('E2e-Secret-123')
  await page.getByRole('button', { name: 'Se connecter' }).click(); await expect(page).toHaveURL(/\/studio/); await page.goto(`/studio/${temporarySite}/forms`)
  const main = page.locator('main').first()
  await expect(main.getByRole('button', { name: 'Nouveau formulaire', exact: true })).toBeVisible()
  await main.getByRole('button', { name: 'Demande de devis • published', exact: true }).click()
  await expect(main.getByRole('button', { name: 'Dupliquer', exact: true })).toBeVisible()
  expect(failures).toEqual([]); expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
})
