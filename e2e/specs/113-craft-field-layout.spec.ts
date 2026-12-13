import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft field layout persists widths, reusable fields, and editor conditions', async ({ page }) => {
  const slug = `craft-layout-${Date.now().toString(36)}`, docSlug = `layout-${Date.now().toString(36)}`
  const errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  let reusableFieldId: string | null = null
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
      expect((await reusableResponse).status()).toBe(201)
      await expect(manager.getByTestId('reusable-fields-success')).toContainText('créé.')
    })
    await test.step('select Articles target', async () => {
      const manager = page.getByTestId('reusable-fields-manager')
      const target = manager.getByTestId('reusable-field-target').getByRole('button', { name: 'Articles', exact: true })
      await expect(target).toBeVisible({ timeout: 5000 }); await target.click({ timeout: 5000 })
      await expect(target).toContainText('● Articles', { timeout: 5000 })
    })
    await test.step('instantiate reusable field', async () => {
      const manager = page.getByTestId('reusable-fields-manager')
      const createdItem = manager.getByTestId('reusable-field-item').filter({ hasText: 'Surtitre E2E' })
      const instantiate = createdItem.getByTestId('reusable-field-instantiate')
      await expect(instantiate).toBeVisible({ timeout: 5000 })
      await expect(instantiate).toBeEnabled({ timeout: 5000 })
      const responseWait = page.waitForResponse(response => {
        try { return new URL(response.url()).pathname === `/api/v1/admin/sites/${slug}/entity-types/article/fields` && response.request().method() === 'POST' } catch { return false }
      })
      await instantiate.click({ timeout: 5000 })
      const field = await responseWait
      expect(field.status()).toBe(201)
      const addedField = await field.json() as { field?: { reusableFieldId?: unknown } }
      const responseReusableFieldId = addedField.field?.reusableFieldId
      expect(typeof responseReusableFieldId).toBe('string')
      if (typeof responseReusableFieldId !== 'string') throw new Error('Instantiated field response has no reusableFieldId')
      expect(responseReusableFieldId.length).toBeGreaterThan(0)
      reusableFieldId = responseReusableFieldId
      await expect(manager.getByTestId('reusable-fields-success')).toContainText('ajouté à Articles.')
    })
    await test.step('verify reusable field persisted on the entity', async () => {
      if (typeof reusableFieldId !== 'string') throw new Error('No reusableFieldId was captured from instantiation')
      const entities = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`)
      expect(entities.status()).toBe(200)
      const article = (await entities.json() as { items: { uid: string; fields: { name: string; reusableFieldId?: string }[] }[] }).items.find(item => item.uid === 'article')
      expect(article?.fields).toEqual(expect.arrayContaining([expect.objectContaining({ name: 'eyebrow', reusableFieldId })]))
    })
    await test.step('open article editor', async () => {
      await page.goto(`/studio/${slug}/content/article`)
      await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
      await expect(page.locator('[data-craft-field="title"]')).toBeVisible()
    })
    await test.step('save editor condition', async () => {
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
