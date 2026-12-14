import { test, expect } from '@playwright/test'
import { apiFetch, trackPageErrors } from '../helpers'
import { loginFirstE2EUser } from '../helpers-sitegu-fixture'
import { cleanupPlatformSite, type PlatformCleanup } from '../helpers-content-platform'

test('GraphQL playground executes and persists a populated CMS query', async ({ page }) => {
  const slug = `graphql-${Date.now().toString(36)}`, fixture: PlatformCleanup = { slug, entities: [], documents: [], persistedQueries: [], snapshots: [] }
  await loginFirstE2EUser(page)
  try {
    const site = await apiFetch('/api/v1/admin/sites', { method: 'POST', body: JSON.stringify({ slug, name: 'GraphQL E2E' }) })
    expect(site.status()).toBe(201); fixture.siteId = (await site.json() as { id: string }).id
    const entity = await apiFetch(`/api/v1/admin/sites/${slug}/entity-types`, { method: 'POST', body: JSON.stringify({ uid: 'articles', displayName: 'Articles', singularName: 'Article', pluralName: 'Articles', fields: [{ name: 'title', label: 'Title', fieldType: 'string' }] }) })
    expect(entity.status()).toBe(201); fixture.entities.push('articles')
    const created = await apiFetch(`/api/v1/cms/${slug}/articles`, { method: 'POST', body: JSON.stringify({ slug: 'p60-graphql-known', data: { title: 'P60 GraphQL known article' }, status: 'draft' }) })
    expect(created.status()).toBe(201)
    const document = await created.json() as { id: string }
    fixture.documents.push({ uid: 'articles', id: document.id })
    expect((await apiFetch(`/api/v1/cms/${slug}/articles/${document.id}/publish`, { method: 'POST', body: '{}' })).status()).toBe(200)
    const query = '{ articles { id data } }'
    const raw = await apiFetch(`/api/v1/graphql/${slug}`, { method: 'POST', body: JSON.stringify({ query }) })
    expect(raw.status()).toBe(200)
    const rawData = (await raw.json() as { data: { articles: { items: { id: string; data: { title: string } }[] } } }).data
    expect(rawData.articles.items).toContainEqual(expect.objectContaining({ id: document.id, data: expect.objectContaining({ title: 'P60 GraphQL known article' }) }))
    const saved = await apiFetch(`/api/v1/admin/sites/${slug}/persisted-queries`, { method: 'POST', body: JSON.stringify({ query, name: 'P60 Articles' }) })
    expect(saved.status()).toBe(201)
    const savedQuery = await saved.json() as { id: string; hash: string }
    fixture.persistedQueries.push(savedQuery.id)
    const lookup = await apiFetch(`/api/v1/graphql/${slug}`, { method: 'POST', body: JSON.stringify({ extensions: { persistedQuery: { sha256Hash: savedQuery.hash } } }) })
    expect(lookup.status()).toBe(200); expect(await lookup.json()).toEqual({ data: rawData })
    const errors = trackPageErrors(page), consoleErrors: string[] = []
    page.on('console', message => { if (message.type() === 'error') consoleErrors.push(message.text()) })
    await page.goto(`/studio/${slug}/entries`)
    await page.getByRole('navigation', { name: 'Navigation Studio' }).getByRole('link', { name: 'GraphQL', exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/studio/${slug}/graphql$`))
    await expect(page.getByText('API GraphQL', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'P60 Articles', exact: true }).click()
    const result = page.getByLabel('JSON result', { exact: true })
    await expect.poll(async () => JSON.parse(await result.inputValue())).toEqual({ data: rawData })
    expect(errors).toEqual([]); expect(consoleErrors).toEqual([])
  } finally { if (fixture.siteId) await cleanupPlatformSite(fixture) }
})
