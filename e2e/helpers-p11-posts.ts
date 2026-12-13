import { expect, type Page } from '@playwright/test'

const site = 'social-community-1'

export async function createAndPublishTextPost(page: Page, input: { title: string; slug: string; author: string }, onCreated?: (id: string) => void) {
  await page.goto(`/studio/${site}/content/post`)
  await expect(page.getByRole('button', { name: /Nouvelle fiche/ })).toBeVisible()
  await page.getByRole('button', { name: /Nouvelle fiche/ }).click()
  await page.getByLabel('Title').fill(input.title)
  await page.getByLabel('Body').fill(`Post de test des interactions · ${input.slug}`)
  await page.getByLabel('Author').fill(input.author)
  const created = page.waitForResponse(response => response.url().endsWith(`/api/v1/cms/${site}/post`) && response.request().method() === 'POST')
  const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Créer', exact: true }).click()
  const response = await created
  expect(response.status()).toBe(201)
  expect((response.request().postDataJSON() as { slug?: string }).slug).toBe(input.slug)
  const document = await response.json() as { id: string }
  expect(document.id).toBeTruthy()
  onCreated?.(document.id)
  await refreshed
  await page.getByLabel('Rechercher des fiches').fill(input.slug)
  const row = page.getByTestId('entry-row').filter({ hasText: input.slug })
  await expect(row).toBeVisible()
  await page.getByRole('checkbox', { name: `Sélectionner ${input.slug}` }).click()
  const published = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/publish`) && response.request().method() === 'POST')
  const publishRefresh = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Publier (1)', exact: true }).click()
  expect((await published).status()).toBe(200)
  await publishRefresh
  return document.id
}

export async function deleteCreatedSocialPost(page: Page, postId: string, slug: string) {
  if (!/^p11-social-[a-z0-9]+$/i.test(slug)) throw new Error('Refusing to clean a post without a unique P11 slug.')
  const loaded = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.goto(`/studio/${site}/content/post`)
  const response = await loaded
  expect(response.status()).toBe(200)
  const payload = await response.json() as { items?: { id: string; slug: string | null }[] }
  const matches = (payload.items ?? []).filter((item) => item.slug === slug)
  if (matches.length === 0) return
  if (matches.length !== 1) throw new Error(`Refusing to delete ambiguous P11 slug ${slug}.`)
  if (postId && matches[0]?.id !== postId) throw new Error(`Refusing to delete ${slug}: its document ID differs from the created ID.`)
  const expectedId = postId || matches[0]!.id
  await page.getByLabel('Rechercher des fiches').fill(slug)
  const row = page.getByTestId('entry-row').filter({ hasText: slug })
  await expect(row).toHaveCount(1, { timeout: 10_000 })
  const selected = page.getByRole('checkbox', { name: `Sélectionner ${slug}`, exact: true })
  await expect(selected).toBeVisible()
  await selected.click()
  const deleted = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post/bulk/delete`) && response.request().method() === 'POST')
  const refreshed = page.waitForResponse(response => response.url().includes(`/api/v1/cms/${site}/post?`) && response.request().method() === 'GET')
  await page.getByRole('button', { name: 'Supprimer (1)', exact: true }).click()
  const deleteResponse = await deleted
  const requestBody = deleteResponse.request().postDataJSON() as { ids?: string[] }
  const responseBody = await deleteResponse.text()
  const requestedIds = requestBody.ids ?? []
  if (requestedIds.length !== 1 || requestedIds[0] !== expectedId) {
    throw new Error(`P11 cleanup targeted unexpected document: slug=${slug} expectedId=${expectedId} ids=${JSON.stringify(requestedIds)} status=${deleteResponse.status()} body=${responseBody}`)
  }
  if (deleteResponse.status() !== 200) {
    throw new Error(`P11 cleanup failed: method=${deleteResponse.request().method()} url=${deleteResponse.url()} id=${expectedId} status=${deleteResponse.status()} body=${responseBody}`)
  }
  const refreshResponse = await refreshed
  expect(refreshResponse.status()).toBe(200)
  const remaining = await refreshResponse.json() as { items?: { id: string; slug: string | null }[] }
  expect((remaining.items ?? []).some((item) => item.id === expectedId || item.slug === slug)).toBe(false)
  await page.getByLabel('Rechercher des fiches').fill(slug)
  await expect(row).toHaveCount(0)
}
