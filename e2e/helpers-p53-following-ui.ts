import { expect, type APIRequestContext, type Page } from '@playwright/test'
import type { P52Demo } from './helpers-p52-full-api'
import { API } from './helpers'

type FeedItem = { id: string; slug: string | null; createdAt: string; data: { author?: string } }
const endpoint = (slug: string) => `/api/v1/public/${slug}/social/following/post`
async function selectFollowing(page: Page, demo: P52Demo): Promise<FeedItem[]> {
  const responsePromise = page.waitForResponse(r => r.url().includes(endpoint(demo.slug)) && r.request().method() === 'GET')
  await page.getByTestId('social-feed-mode-following').click()
  const response = await responsePromise
  expect(response.status()).toBe(200)
  return ((await response.json()) as { items: FeedItem[] }).items
}
async function assertFollowingDom(page: Page, demo: P52Demo) {
  const expected = [...demo.followingPosts.included].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  const cards = page.getByTestId(/^social-following-post-/)
  await expect(cards).toHaveCount(expected.length)
  for (const post of expected) await expect(page.getByTestId(`social-following-post-${post.slug}`)).toContainText(post.title)
  await expect(page.getByTestId(`social-following-post-${demo.followingPosts.excluded.slug}`)).toHaveCount(0)
}
async function assertFollowing(page: Page, demo: P52Demo) {
  const items = await selectFollowing(page, demo)
  const expected = [...demo.followingPosts.included].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  expect(items.map(item => item.slug)).toEqual(expected.map(item => item.slug))
  await assertFollowingDom(page, demo)
}
export async function assertP53AnonymousFollowing(page: Page, request: APIRequestContext, demo: P52Demo) {
  const unauth = await request.get(`${API}${endpoint(demo.slug)}`)
  expect(unauth.status()).toBe(401)
  await page.goto(`/s/${demo.slug}`)
  await expect(page.getByTestId('social-feed-mode-for-you')).toHaveAttribute('aria-pressed', 'true')
  for (const post of [...demo.followingPosts.included, demo.followingPosts.excluded]) {
    const card = page.locator(`a[href="/s/${demo.slug}/posts/${post.slug}"]`)
    await expect(card).toHaveCount(1); await expect(card).toContainText(post.title)
  }
  await page.getByTestId('social-feed-mode-following').click()
  await expect(page.getByText('Connectez-vous pour voir les publications des comptes suivis.')).toBeVisible()
}
export async function exerciseP53Following(page: Page, demo: P52Demo) {
  await page.goto(`/s/${demo.slug}/membre/${demo.author.handle}`)
  const follow = page.getByTestId('social-follow-button')
  await expect(follow).toHaveText(/^Suivre$/); await follow.click(); await expect(follow).toHaveText(/Abonné·e/)
  await page.goto(`/s/${demo.slug}`); await assertFollowing(page, demo)
  const reloaded = page.waitForResponse(r => r.url().includes(endpoint(demo.slug)) && r.request().method() === 'GET')
  await page.reload(); const response = await reloaded; expect(response.status()).toBe(200)
  const items = (await response.json() as { items: FeedItem[] }).items
  const expected = [...demo.followingPosts.included].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  expect(items.map(item => item.slug)).toEqual(expected.map(item => item.slug))
  const tab = page.getByTestId('social-feed-mode-following')
  await expect(tab).toHaveAttribute('aria-pressed', 'true'); await assertFollowingDom(page, demo)
  await page.goto(`/s/${demo.slug}/membre/${demo.author.handle}`); await follow.click(); await expect(follow).toHaveText(/^Suivre$/)
  await page.goto(`/s/${demo.slug}`); const empty = await selectFollowing(page, demo); expect(empty).toHaveLength(0)
  await expect(page.getByText('Aucune publication des comptes suivis.', { exact: true })).toBeVisible()
  await page.evaluate((slug) => sessionStorage.setItem(`rs:visitor-jwt:${slug}`, 'expired-test-jwt'), demo.slug)
  const expired = page.waitForResponse(r => r.url().includes(endpoint(demo.slug)) && r.request().method() === 'GET')
  await page.reload(); expect((await expired).status()).toBe(401)
  await expect(page.getByText('Votre session visiteur a expiré. Reconnectez-vous pour consulter vos abonnements.')).toBeVisible()
}
