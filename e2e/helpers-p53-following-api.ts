import type { APIRequestContext } from '@playwright/test'
import { assertP52Status } from './helpers-p52-cleanup'
import { p52Request } from './helpers-p52-token-api'

export type P53FeedDraft = { id: string; slug: string; title: string; createdAt: string }
export type P53FeedPost = P53FeedDraft & { publishedAt: string }
export async function createP53FeedDraft(request: APIRequestContext, token: string, siteSlug: string, postSlug: string, title: string, author: string, mediaId: string): Promise<P53FeedDraft> {
  await new Promise(resolve => setTimeout(resolve, 20))
  const created = await p52Request(request, token, `/api/v1/cms/${siteSlug}/post`, 'POST', { data: { title, body: title, author, media: mediaId }, slug: postSlug, status: 'draft' })
  await assertP52Status(created, 201, 'following post creation')
  const post = await created.json() as { id: string; slug: string; createdAt: string }
  return { ...post, slug: postSlug, title }
}
export async function publishP53FeedPost(request: APIRequestContext, token: string, siteSlug: string, draft: P53FeedDraft): Promise<P53FeedPost> {
  await new Promise(resolve => setTimeout(resolve, 20))
  const response = await p52Request(request, token, `/api/v1/cms/${siteSlug}/post/${draft.id}/publish`, 'POST', {})
  await assertP52Status(response, 200, 'following post publish')
  const published = await response.json() as { publishedAt?: string | null }
  return { ...draft, publishedAt: published.publishedAt ?? draft.createdAt }
}
