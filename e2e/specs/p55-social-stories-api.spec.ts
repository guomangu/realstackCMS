import { expect, test } from '@playwright/test'
import { API } from '../helpers'
import { cleanupP55Stories } from '../helpers-p55-story-cleanup'
import { createP55Story, listP55Stories } from '../helpers-p55-story-api'
import { provisionP55Stories } from '../helpers-p55-story-provision'

test('P55 creates API-only photo stories with audience, expiry, seen, and ownership rules', async ({ request }) => {
  test.setTimeout(180_000)
  const suffix = `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
  let demo: Awaited<ReturnType<typeof provisionP55Stories>> | undefined
  try {
    demo = await provisionP55Stories(request, suffix)
    const { main, foreign, actors, stories, agent } = demo, path = `/api/v1/public/${main.slug}/social/stories`
    expect((await request.get(`${API}${path}`)).status()).toBe(401)
    expect((await request.get(`${API}${path}`, { headers: { authorization: `Bearer ${actors.foreign.jwt}` } })).status()).toBe(401)
    expect((await request.get(`${API}/api/v1/public/${foreign.slug}/social/stories`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })).status()).toBe(401)
    const listed = await listP55Stories(request, main.slug, actors.viewer.jwt)
    expect(new Set(listed.map((item) => item.id))).toEqual(new Set([stories.own, stories.followed]))
    const own = listed.find((item) => item.id === stories.own)!, followed = listed.find((item) => item.id === stories.followed)!
    expect(own).toMatchObject({ author: actors.viewer.username, authorId: actors.viewer.id, isOwn: true, caption: 'Viewer story', altText: 'P55 viewer photo' })
    expect(own.media).toMatch(/^\/api\/v1\/media\/[0-9a-f-]+\.png$/i)
    expect(followed).toMatchObject({ author: actors.followed.username, authorId: actors.followed.id, isOwn: false, altText: 'P55 viewer photo', seenByMe: false, media: own.media })
    expect(Date.parse(own.expiresAt)).toBeGreaterThan(Date.now() + 23 * 60 * 60 * 1000)
    expect(Date.parse(own.expiresAt)).toBeLessThan(Date.now() + 25 * 60 * 60 * 1000)
    const foreignMedia = await createP55Story(request, main.slug, actors.viewer.jwt, foreign.mediaId)
    expect(foreignMedia.status()).toBe(404); expect(((await foreignMedia.json()) as any).error.code).toBe('MEDIA_NOT_FOUND')
    await verifyP55SeenAndDelete(request, demo)
    await verifyP55ForeignStory(request, demo)
    expect(agent?.id).toBeTruthy()
  } finally { if (demo) await cleanupP55Stories(request, demo) }
})
async function verifyP55SeenAndDelete(request: Parameters<typeof createP55Story>[0], demo: Awaited<ReturnType<typeof provisionP55Stories>>) {
  const { main, actors, stories } = demo, base = `/api/v1/public/${main.slug}/social/stories`
  for (let count = 0; count < 2; count++) {
    const result = await request.post(`${API}${base}/${stories.followed}/seen`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })
    expect(result.status()).toBe(200); expect(await result.json()).toEqual({ storyId: stories.followed, seenByMe: true })
  }
  expect((await listP55Stories(request, main.slug, actors.viewer.jwt)).find((item) => item.id === stories.followed)?.seenByMe).toBe(true)
  expect((await request.delete(`${API}${base}/${stories.followed}`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })).status()).toBe(404)
  expect((await request.delete(`${API}${base}/${stories.own}`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })).status()).toBe(200)
}
async function verifyP55ForeignStory(request: Parameters<typeof createP55Story>[0], demo: Awaited<ReturnType<typeof provisionP55Stories>>) {
  const { main, foreign, actors, stories } = demo, base = `/api/v1/public/${main.slug}/social/stories`
  expect((await request.post(`${API}${base}/${stories.foreign}/seen`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })).status()).toBe(404)
  expect((await request.delete(`${API}${base}/${stories.foreign}`, { headers: { authorization: `Bearer ${actors.viewer.jwt}` } })).status()).toBe(404)
  expect((await listP55Stories(request, foreign.slug, actors.foreign.jwt)).map((item) => item.id)).toEqual([stories.foreign])
  const expired = await listP55Stories(request, main.slug, actors.viewer.jwt)
  expect(expired.some((item) => item.id === stories.expired || item.id === stories.stranger)).toBe(false)
}
