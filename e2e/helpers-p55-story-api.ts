import type { APIRequestContext } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { API } from './helpers'
import { assertP52Status } from './helpers-p52-cleanup'
import { p52Request } from './helpers-p52-token-api'

const password = 'P55-Visitor-Password-2026'
const storiesPath = (slug: string) => `/api/v1/public/${slug}/social/stories`
export type P55StoryItem = { id: string; author: string; authorId: string; media: string; altText: string; caption?: string; createdAt: string; expiresAt: string; seenByMe: boolean; isOwn: boolean }
export async function registerP55Visitor(request: APIRequestContext, slug: string, username: string) {
  const email = `${username}@p55.realstack.test`, result = await request.post(`${API}/api/v1/public/${slug}/auth/register`, { data: { email, username, password } })
  await assertP52Status(result, 201, 'P55 visitor registration')
  const body = await result.json() as { user: { id: string; username: string }; jwt: string }
  return { ...body.user, email, jwt: body.jwt }
}
export async function uploadP55Photo(request: APIRequestContext, slug: string, token: string, alt: string) {
  const result = await request.post(`${API}/api/v1/cms/${slug}/media`, { headers: { authorization: `Bearer ${token}` }, multipart: { file: { name: 'p55-story.png', mimeType: 'image/png', buffer: await readFile(resolve(process.cwd(), 'e2e/assets/p12-neutral-photo.png')) }, alt } })
  await assertP52Status(result, 201, 'P55 photo upload')
  return (await result.json() as { id: string }).id
}
export function createP55Story(request: APIRequestContext, slug: string, jwt: string, mediaId: string, extra: Record<string, unknown> = {}) {
  return request.post(`${API}${storiesPath(slug)}`, { headers: { authorization: `Bearer ${jwt}` }, data: { mediaId, ...extra } })
}
export async function listP55Stories(request: APIRequestContext, slug: string, jwt: string): Promise<P55StoryItem[]> {
  const response = await request.get(`${API}${storiesPath(slug)}`, { headers: { authorization: `Bearer ${jwt}` } })
  await assertP52Status(response, 200, 'P55 story listing')
  return (await response.json() as { items: P55StoryItem[] }).items
}
export async function seedP55ExpiredStory(request: APIRequestContext, token: string, slug: string, mediaId: string, ownerId: string, author: string) {
  const response = await p52Request(request, token, `/api/v1/cms/${slug}/story`, 'POST', { slug: `expired-${Date.now()}`, status: 'draft', data: { media: mediaId, 'owner-id': ownerId, author, 'expires-at': new Date(Date.now() - 60_000).toISOString() } })
  await assertP52Status(response, 201, 'P55 expired story fixture')
  const story = await response.json() as { id: string }
  await assertP52Status(await p52Request(request, token, `/api/v1/cms/${slug}/story/${story.id}/publish`, 'POST', {}), 200, 'P55 expired story publish')
  return story.id
}
