import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

const p48diag = { reusableCreateStatus: null as number | null, targetSelected: false, reusableItemCount: 0, successVisible: false, errorVisible: false, instantiateEnabled: false, instantiateDisabled: false, ariaDisabled: false, requestStarted: false, instantiateStatus: null as number | null, reusableFieldIdPresent: null as boolean | null }
test.afterEach(() => console.log(`P48_113_DIAG ${JSON.stringify(p48diag)}`))

test('Craft field layout persists widths, reusable fields, and editor conditions', async ({ page }) => {
  const slug = `craft-layout-${Date.now().toString(36)}`, docSlug = `layout-${Date.now().toString(36)}`
  Object.assign(p48diag, { reusableCreateStatus: null, targetSelected: false, reusableItemCount: 0, successVisible: false, errorVisible: false, instantiateEnabled: false, instantiateDisabled: false, ariaDisabled: false, requestStarted: false, instantiateStatus: null, reusableFieldIdPresent: null })
  const fieldPath = `/api/v1/admin/sites/${slug}/entity-types/article/fields`
  const isFieldPost = (url: string, method: string) => { try { return new URL(url).pathname === fieldPath && method === 'POST' } catch { return false } }
  page.on('request', request => { if (isFieldPost(request.url(), request.method())) p48diag.requestStarted = true })
  page.on('response', response => { if (isFieldPost(response.url(), response.request().method())) p48diag.instantiateStatus = response.status() })
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  await withCraftSite(slug, 'Craft Layout E2E', async () => {
    await test.step('seed entity and persist layout width', async () => {
      await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [{ name: 'title', label: 'Title', fieldType: 'string' }])
      await createCraftDocument(slug, 'article', docSlug, { title: 'Layout seed' })
      await loginFirstE2EUser(page); await page.goto(`/studio/${slug}/entities`)
      const designer = page.getByTestId('field-layout-designer'); await expect(designer).toBeVisible()
      for (const tab of ['Contenu', 'SEO & Partage', 'Relations & API']) await expect(designer.getByRole('tab', { name: tab, exact: true })).toBeVisible()
      await designer.getByRole('tab', { name: 'Contenu', exact: true }).click()
      await designer.getByRole('button', { name: 'title 50% de largeur', exact: true }).click()
      await expect.poll(async () => {
        const response = await apiFetch(`/api/v1/admin/sites/${slug}/craft/entities/article/layout`)
        const body = await response.json() as { fields: { name: string; widthPct: number }[] }
        return body.fields.find(field => field.name === 'title')?.widthPct
      }).toBe(50)
    })
    await test.step('create reusable field', async () => {
      const manager = page.getByTestId('reusable-fields-manager'); await expect(manager).toBeVisible()
      await manager.getByLabel('Identifiant', { exact: true }).fill('eyebrow')
      await manager.getByLabel('Libellé', { exact: true }).fill('Surtitre E2E')
      await manager.getByRole('button', { name: 'Type de champ : Texte court', exact: true }).click()
      await manager.getByRole('button', { name: 'Texte court', exact: true }).click()
      const reusableResponse = page.waitForResponse(response => {
        try { return new URL(response.url()).pathname === `/api/v1/admin/sites/${slug}/craft/reusable-fields` && response.request().method() === 'POST' } catch { return false }
      })
      await manager.getByRole('button', { name: 'Créer un champ réutilisable', exact: true }).click()
      p48diag.reusableCreateStatus = (await reusableResponse).status()
      expect(p48diag.reusableCreateStatus).toBe(201)
      await expect(manager.getByTestId('reusable-fields-success')).toContainText('créé.')
    })
    await test.step('select Articles target', async () => {
      const manager = page.getByTestId('reusable-fields-manager')
      const target = manager.getByTestId('reusable-field-target').getByRole('button', { name: 'Articles', exact: true })
      await expect(target).toBeVisible({ timeout: 5000 }); await target.click({ timeout: 5000 })
      await expect(target).toContainText('● Articles', { timeout: 5000 }); p48diag.targetSelected = true
    })
    await test.step('instantiate reusable field', async () => {
      const manager = page.getByTestId('reusable-fields-manager')
      const instantiate = manager.getByTestId('reusable-field-instantiate').getByRole('button', { name: 'Instancier Surtitre E2E', exact: true })
      p48diag.reusableItemCount = await manager.getByTestId('reusable-field-item').count()
      p48diag.successVisible = await manager.getByTestId('reusable-fields-success').isVisible()
      p48diag.errorVisible = await manager.getByTestId('reusable-fields-error').isVisible()
      await expect(instantiate).toBeVisible({ timeout: 5000 })
      p48diag.instantiateEnabled = await instantiate.isEnabled(); p48diag.instantiateDisabled = await instantiate.isDisabled()
      p48diag.ariaDisabled = await instantiate.getAttribute('aria-disabled') === 'true'
      await expect(instantiate).toBeEnabled({ timeout: 5000 })
      const requestWait = page.waitForRequest(request => isFieldPost(request.url(), request.method()), { timeout: 10000 }).catch(() => null)
      const responseWait = page.waitForResponse(response => isFieldPost(response.url(), response.request().method()), { timeout: 10000 }).catch(() => null)
      await instantiate.click({ timeout: 5000 })
      expect(await requestWait).not.toBeNull()
      const field = await responseWait; expect(field).not.toBeNull()
      if (!field) throw new Error('No instantiation response')
      p48diag.instantiateStatus = field.status(); expect(p48diag.instantiateStatus).toBe(201)
      const addedField = await field.json() as { reusableFieldId?: unknown }
      p48diag.reusableFieldIdPresent = typeof addedField.reusableFieldId === 'string' && addedField.reusableFieldId.length > 0
      expect(p48diag.reusableFieldIdPresent).toBe(true)
      await expect(manager.getByTestId('reusable-fields-success')).toContainText('ajouté à Articles.')
      const entities = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`)
      const article = (await entities.json() as { items: { uid: string; fields: { name: string; reusableFieldId?: string }[] }[] }).items.find(item => item.uid === 'article')
      expect(article?.fields).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'eyebrow', reusableFieldId: expect.any(String) })]))
    })
    await test.step('save editor condition', async () => {
      await page.goto(`/studio/${slug}/content/article`)
      await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
      const titleField = page.locator('[data-craft-field="title"]')
      await expect(titleField.getByPlaceholder('Field', { exact: true })).toBeVisible()
      await expect(titleField.getByPlaceholder('equals', { exact: true })).toBeVisible()
      await titleField.getByPlaceholder('Field', { exact: true }).fill('title')
      await titleField.getByPlaceholder('equals', { exact: true }).fill('Ready')
      await page.getByRole('button', { name: 'Enregistrer brouillon', exact: true }).click()
      await expect(page.getByText('Brouillon enregistré.', { exact: true })).toBeVisible()
    })
    expect(errors.length, 'pageerror_count').toBe(0); expect(consoleErrors.length, 'console_error_count').toBe(0)
  })
})
