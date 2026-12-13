import { test, expect } from '@playwright/test'
import { basename, resolve } from 'node:path'
import { apiFetch, trackPageErrors } from '../helpers'
import { createCraftDocument, createCraftEntity, withCraftSite } from '../helpers-craft-fixture'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'

test('Craft index, relations, drafts, revisions, and media controls persist', async ({ page }) => {
  const slug = `craft-index-${Date.now().toString(36)}`, docSlug = `article-${Date.now().toString(36)}`
  const authorSlug = `author-${Date.now().toString(36)}`, mediaFile = resolve('e2e/assets/p12-neutral-photo.png')
  const mediaName = basename(mediaFile), errors = trackPageErrors(page), consoleErrors: string[] = []
  page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
  await withCraftSite(slug, 'Craft Index E2E', async () => {
    await createCraftEntity(slug, 'author', 'Authors', 'Author', 'Authors', [{ name: 'name', label: 'Name', fieldType: 'string' }])
    await createCraftEntity(slug, 'article', 'Articles', 'Article', 'Articles', [
      { name: 'title', label: 'Title', fieldType: 'string' },
      { name: 'author', label: 'Author', fieldType: 'relation', relationConfig: { targetEntityUid: 'author', cardinality: 'manyToOne' } },
    ])
    const author = await createCraftDocument(slug, 'author', authorSlug, { name: 'Writer E2E' })
    const article = await createCraftDocument(slug, 'article', docSlug, { title: 'Seed article', author: [] })
    await test.step('authenticate and open article index', async () => { await loginFirstE2EUser(page); await page.goto(`/studio/${slug}/content/article`) })
    await test.step('open index column settings', async () => { await page.getByRole('button', { name: '⚙ Colonnes', exact: true }).click(); await expect(page.getByText('Colonnes visibles', { exact: true })).toBeVisible() })
    await test.step('deselect Author column', async () => { const active = page.getByRole('button', { name: '☑ Author', exact: true }), inactive = page.getByRole('button', { name: '□ Author', exact: true }); await expect(active).toHaveCount(1); await expect(inactive).toHaveCount(0); await active.click(); await expect(inactive).toHaveCount(1); await expect(active).toHaveCount(0) })
    await test.step('save index column settings', async () => { const write = page.waitForResponse(r => r.url().endsWith('/entity-types/article/layouts') && r.request().method() === 'PUT'); await page.getByRole('button', { name: 'Enregistrer', exact: true }).click(); expect((await write).status()).toBe(200) })
    await test.step('reload and verify saved Author column', async () => {
      await page.reload()
      await expect(page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true })).toBeVisible()
      const response = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types/article`); expect(response.status()).toBe(200)
      const entity = await response.json() as { listConfig?: { columns?: string[] } }; expect(entity.listConfig?.columns).toEqual(['title'])
      await page.getByRole('button', { name: '⚙ Colonnes', exact: true }).click()
      await expect(page.getByRole('button', { name: '□ Author', exact: true })).toHaveCount(1)
      await expect(page.getByRole('button', { name: '☑ Author', exact: true })).toHaveCount(0)
      await page.getByRole('button', { name: 'Fermer', exact: true }).click()
    })
    await test.step('edit relation, draft, and restore revision', async () => {
    await page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }).click()
    await page.getByRole('button', { name: authorSlug, exact: true }).click()
    const updateResponse = page.waitForResponse(response => { try { return new URL(response.url()).pathname === `/api/v1/cms/${slug}/article/${article.id}` && response.request().method() === 'PATCH' } catch { return false } }, { timeout: 10000 }); await page.getByRole('button', { name: 'Enregistrer brouillon', exact: true }).click(); expect((await updateResponse).status()).toBe(200)
    await test.step('verify saved relation and reopen editor', async () => { const open = page.getByRole('button', { name: `Ouvrir ${docSlug}`, exact: true }); await expect(open).toBeVisible(); const read = await apiFetch(`/api/v1/cms/${slug}/article?status=all&limit=100&populate=${encodeURIComponent(JSON.stringify(['author']))}`); expect(read.status()).toBe(200); const items = (await read.json() as { items: { id: string; relations: { author?: { id: string } | { id: string }[] } }[] }).items; const relation = items.find(row => row.id === article.id)?.relations.author; expect(Array.isArray(relation) ? relation.map(item => item.id) : relation ? [relation.id] : []).toContain(author.id); await open.click() })
    await page.getByRole('button', { name: 'Save named draft', exact: true }).first().click()
    await page.getByPlaceholder('Draft name', { exact: true }).fill('P48 named draft')
    const draftWrite = page.waitForResponse(response => response.url().includes(`/craft/documents/${article.id}/draft`) && response.request().method() === 'PUT')
    await page.getByRole('button', { name: 'Save named draft', exact: true }).last().click()
    expect((await draftWrite).status()).toBe(201)
    const draftRead = await apiFetch(`/api/v1/admin/sites/${slug}/craft/documents/${article.id}/draft`)
    expect(JSON.stringify(await draftRead.json())).toContain('P48 named draft')
    const title = page.getByLabel('Title', { exact: true })
    await title.fill('First revision'); await expect(page.getByText('Autosauvegarde enregistrée.', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Enregistrer brouillon', exact: true }).click()
    await expect(page.getByText('Brouillon enregistré.', { exact: true })).toBeVisible()
    await title.fill('Second revision'); await expect(page.getByText('Autosauvegarde enregistrée.', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Enregistrer brouillon', exact: true }).click()
    await expect(page.getByText('Brouillon enregistré.', { exact: true })).toBeVisible()
    await page.getByText('Historique / diff', { exact: true }).click()
    await expect(page.getByText('Révisions', { exact: true })).toBeVisible()
    const revisionsResponse = await apiFetch(`/api/v1/cms/${slug}/article/${article.id}/revisions`)
    const revisions = (await revisionsResponse.json() as { items: { version: number }[] }).items
    const versions = revisions.map(revision => revision.version).sort((a, b) => b - a)
    expect(versions.length).toBeGreaterThanOrEqual(2)
    await page.getByRole('button', { name: `Restaurer v${versions[1]}`, exact: true }).click()
    await expect.poll(async () => { const response = await apiFetch(`/api/v1/cms/${slug}/article?status=all&limit=100`); expect(response.status()).toBe(200); const items = (await response.json() as { items: { id: string; data: { title: string } }[] }).items; return items.find(item => item.id === article.id)?.data.title }).toBe('First revision')
    })
    await test.step('upload and replace media', async () => {
    await page.goto(`/studio/${slug}/media`)
    const uploadChooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Importer des fichiers', exact: true }).click()
    await (await uploadChooser).setFiles(mediaFile)
    await expect(page.getByText(mediaName, { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Définir le point focal', exact: true }).click()
    const card = page.getByText(mediaName, { exact: true }).locator('xpath=..')
    const focalWrite = page.waitForResponse(response => response.url().includes('/focal') && response.request().method() === 'PATCH')
    await card.getByRole('button').first().click(); expect((await focalWrite).status()).toBe(200)
    await card.getByRole('button', { name: 'Détails', exact: true }).click()
    await expect(page.getByText('Détails du média', { exact: true })).toBeVisible()
    await expect(page.getByLabel('Texte alternatif', { exact: true })).toBeVisible()
    const mediaResponse = await apiFetch(`/api/v1/cms/${slug}/media?limit=100`)
    const media = (await mediaResponse.json() as { items: { id: string; filename: string }[] }).items.find(item => item.filename === mediaName)
    expect(media?.id).toBeTruthy()
    const replaceChooser = page.waitForEvent('filechooser')
    await page.getByRole('button', { name: 'Remplacer le fichier', exact: true }).click()
    const replacement = page.waitForResponse(response => response.url().includes(`/media/${media!.id}/replace`) && response.request().method() === 'POST')
    await (await replaceChooser).setFiles(mediaFile)
    expect((await replacement).status()).toBe(200)
    })
    await test.step('save named index view', async () => {
    await page.getByRole('button', { name: 'Fermer', exact: true }).click()
    await page.goto(`/studio/${slug}/content/article`)
    const viewSave = page.waitForResponse(response => response.url().includes('/craft/views') && response.request().method() === 'POST')
    await page.getByRole('button', { name: 'Enregistrer cette vue', exact: true }).click()
    const createdView = await viewSave
    expect(createdView.status()).toBe(201)
    const view = await createdView.json() as { name: string }
    expect(view.name).toBeTruthy()
    await page.reload()
    await expect(page.getByTestId('craft-sidebar').getByRole('button', { name: view.name, exact: true })).toBeVisible()
    })
    expect(errors.length, 'pageerror_count').toBe(0); expect(consoleErrors.length, 'console_error_count').toBe(0)
  })
})
