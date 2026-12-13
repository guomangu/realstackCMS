import type { APIRequestContext } from '@playwright/test'
import { assertP52Status } from './helpers-p52-cleanup'
import { p52Request } from './helpers-p52-token-api'

export type P53FeedPost = { id: string; slug: string; title: string; createdAt: string }
export async function createP53FeedPost(request: APIRequestContext, token: string, siteSlug: string, postSlug: string, title: string, author: string): Promise<P53FeedPost> {
  await new Promise(resolve => setTimeout(resolve, 20))
  const created = await p52Request(request, token, `/api/v1/cms/${siteSlug}/post`, 'POST', { data: { title, body: title, author }, slug: postSlug, status: 'draft' })
  await assertP52Status(created, 201, 'following post creation')
  const post = await created.json() as { id: string; slug: string; createdAt: string }
  await assertP52Status(await p52Request(request, token, `/api/v1/cms/${siteSlug}/post/${post.id}/publish`, 'POST', {}), 200, 'following post publish')
  return { ...post, slug: postSlug, title }
}
