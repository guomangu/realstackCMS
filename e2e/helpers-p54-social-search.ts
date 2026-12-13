import { expect, type Page } from '@playwright/test'
import type { P52Demo } from './helpers-p52-full-api'

export async function assertP54SocialSearch(page: Page, demo: P52Demo) {
  const open = page.getByRole('button', { name: 'Rechercher et filtrer', exact: true })
  await expect(open).toBeVisible()
  await expect(page.getByLabel('Filtrer par #hashtag')).toHaveCount(0)
  await open.click()
  const drawer = page.getByRole('dialog', { name: 'Rechercher et filtrer' })
  await expect(drawer).toBeVisible()
  const tag = drawer.getByLabel('Filtrer par #hashtag')
  await expect(tag).toBeVisible()
  await expect(drawer.getByTestId('search-entity-chips')).toBeVisible()
  await expect(drawer.getByTestId('search-sort-chips')).toBeVisible()
  await tag.fill(`#${demo.hashtag}`)
  const resultPromise = page.waitForResponse(response => {
    const url = new URL(response.url())
    return url.pathname === `/api/v1/render/${demo.slug}/search` && url.searchParams.get('tag') === demo.hashtag
  })
  await drawer.getByRole('button', { name: 'Rechercher', exact: true }).click()
  const result = await resultPromise
  expect(result.status()).toBe(200)
  const payload = await result.json() as { items: { slug: string }[] }
  expect(payload.items.map(item => item.slug)).toEqual([demo.postSlug])
  await expect(drawer.getByRole('link', { name: demo.title, exact: true })).toHaveAttribute('href', `/s/${demo.slug}/posts/${demo.postSlug}`)
  await drawer.getByRole('button', { name: /Fermer/ }).click()
  await expect(drawer).toBeHidden()
  await open.click()
  await expect(drawer).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(drawer).toBeHidden()
}
