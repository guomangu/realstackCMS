import { expect, type APIRequestContext, type Page, type Response } from '@playwright/test'
import type { P52Demo } from './helpers-p52-full-api'
import { API } from './helpers'

type FeedItem = { id: string; slug: string | null; createdAt: string; publishedAt: string | null; data: { author?: string } }
const endpoint = (slug: string) => `/api/v1/public/${slug}/social/following/post`
const newestPublishedFirst = <T extends { publishedAt?: string | null; createdAt: string }>(items: T[]) => [...items].sort((a, b) => Date.parse(b.publishedAt ?? b.createdAt) - Date.parse(a.publishedAt ?? a.createdAt))
function followingResponse(page: Page, demo: P52Demo): Promise<Response> {
  return page.waitForResponse(r => r.url().includes(endpoint(demo.slug)) && r.request().method() === 'GET')
}
async function readFollowing(responsePromise: Promise<Response>): Promise<FeedItem[]> {
  const response = await responsePromise
  const status = response.status()
  const payload = status === 200 ? {} as { error?: unknown; code?: unknown } : await response.json().catch(() => ({})) as { error?: unknown; code?: unknown }
  const candidate = typeof payload.error === 'object' && payload.error !== null && 'code' in payload.error ? payload.error.code : payload.code
  const code = typeof candidate === 'string' && /^[A-Z][A-Z0-9_]{0,63}$/.test(candidate) ? candidate : 'UNCLASSIFIED'
  expect(status, `Following API HTTP ${status}, code=${code}`).toBe(200)
  return ((await response.json()) as { items: FeedItem[] }).items
}
async function assertFollowingDom(page: Page, demo: P52Demo) {
  const expected = newestPublishedFirst(demo.followingPosts.included)
  const cards = page.getByTestId(/^social-following-post-/)
  await expect(cards).toHaveCount(expected.length)
  for (const post of expected) {
    const card = page.getByTestId(`social-following-post-${post.slug}`)
    await expect(card).toContainText(post.title)
    await expect(card.locator('img[src*="/api/v1/media/"]')).toHaveCount(1)
  }
  await expect(page.getByTestId(`social-following-post-${demo.followingPosts.excluded.slug}`)).toHaveCount(0)
}
async function assertFollowing(page: Page, demo: P52Demo, responsePromise: Promise<Response>) {
  const items = await readFollowing(responsePromise)
  const expected = newestPublishedFirst(demo.followingPosts.included)
  expect(items.map(item => item.slug)).toEqual(expected.map(item => item.slug))
  await assertFollowingDom(page, demo)
}
export async function assertP53AnonymousFollowing(page: Page, request: APIRequestContext, demo: P52Demo) {
  const unauth = await request.get(`${API}${endpoint(demo.slug)}`)
  expect(unauth.status()).toBe(401)
  await page.goto(`/s/${demo.slug}`)
  await expect(page.getByTestId('social-feed-mode-for-you')).toHaveAttribute('aria-selected', 'true')
  for (const post of [...demo.followingPosts.included, demo.followingPosts.excluded]) {
    const card = page.locator(`a[href="/s/${demo.slug}/posts/${post.slug}"]`)
    await expect(card).toHaveCount(1); await expect(card).toContainText(post.title)
    await expect(card.locator('img[src*="/api/v1/media/"]')).toHaveCount(1)
  }
  await page.getByTestId('social-feed-mode-following').click()
  await expect(page.getByText('Connectez-vous pour voir les publications des comptes suivis.')).toBeVisible()
}
export async function exerciseP53Following(page: Page, demo: P52Demo) {
  await page.goto(`/s/${demo.slug}/membre/${demo.author.handle}`)
  const follow = page.getByTestId('social-follow-button')
  await expect(follow).toHaveText(/^Suivre$/); await follow.click(); await expect(follow).toHaveText(/Abonné·e/)
  const first = followingResponse(page, demo)
  await page.goto(`/s/${demo.slug}`); await assertFollowing(page, demo, first)
  const reloaded = followingResponse(page, demo)
  await page.reload(); await assertFollowing(page, demo, reloaded)
  const tab = page.getByTestId('social-feed-mode-following')
  await expect(tab).toHaveAttribute('aria-selected', 'true'); await assertFollowingDom(page, demo)
  await page.goto(`/s/${demo.slug}/membre/${demo.author.handle}`); await follow.click(); await expect(follow).toHaveText(/^Suivre$/)
  const afterUnfollow = followingResponse(page, demo)
  await page.goto(`/s/${demo.slug}`)
  const empty = await readFollowing(afterUnfollow); expect(empty).toHaveLength(0)
  await expect(page.getByText('Aucune publication des comptes suivis.', { exact: true })).toBeVisible()
  await page.evaluate((slug) => sessionStorage.setItem(`rs:visitor-jwt:${slug}`, 'expired-test-jwt'), demo.slug)
  const expired = page.waitForResponse(r => r.url().includes(endpoint(demo.slug)) && r.request().method() === 'GET')
  await page.reload(); expect((await expired).status()).toBe(401)
  await expect(page.getByRole('alert')).toHaveText('Votre session visiteur a expiré.')
  await expect(page.getByRole('link', { name: 'Reconnectez-vous pour consulter vos abonnements.', exact: true })).toBeVisible()
  await page.evaluate((slug) => sessionStorage.removeItem(`rs:visitor-jwt:${slug}`), demo.slug)
}
