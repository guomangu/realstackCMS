import assert from 'node:assert/strict'
import test from 'node:test'
import { setupStories } from './helpers/social-stories-api.js'

const base = (slug: string) => `/api/v1/public/${slug}/social/stories`
async function createStory(ctx: Awaited<ReturnType<typeof setupStories>>, slug: string, userId: string, siteId: string, mediaId: string, extra = {}) {
  return ctx.app.request(base(slug), { method: 'POST', headers: ctx.headers(ctx.token(userId, siteId)), body: JSON.stringify({ mediaId, ...extra }) })
}
test('stories list self and followed authors only, expires by CMS timestamp, and persists idempotent seen state', async () => {
  const ctx = await setupStories(), path = base('demo')
  assert.equal((await ctx.app.request(path)).status, 401)
  assert.equal((await ctx.app.request(path, { headers: ctx.headers(ctx.expired(ctx.alice.id)) })).status, 401)
  assert.equal((await ctx.app.request(path, { headers: ctx.headers(ctx.token(ctx.alice.id, 'site-other')) })).status, 401)
  await ctx.follow(ctx.alice.id, ctx.bob.id)
  const now = Date.now(), ownResponse = await createStory(ctx, 'demo', ctx.alice.id, 'site-demo', ctx.photo, { caption: 'Viewer story', ownerId: 'spoof', author: 'spoof', expiresAt: '2027-01-01T00:00:00.000Z' })
  assert.equal(ownResponse.status, 201)
  const own = (await ownResponse.json() as { story: any }).story
  assert.equal(own.author, 'alice'); assert.equal(own.authorId, ctx.alice.id); assert.equal(own.isOwn, true)
  const mediaUrl = new URL(own.media, 'http://local.test')
  assert.equal(mediaUrl.pathname, `${path}/${own.id}/media`)
  assert.match(mediaUrl.searchParams.get('sig') ?? '', /^[a-f0-9]{64}$/)
  assert.equal(own.altText, 'P55 story photo')
  assert.equal(own.caption, 'Viewer story'); assert.equal(own.seenByMe, false)
  assert.ok(Math.abs(Date.parse(own.expiresAt) - now - 86_400_000) < 10_000)
  const bob = (await (await createStory(ctx, 'demo', ctx.bob.id, 'site-demo', ctx.photo)).json() as { story: any }).story
  await createStory(ctx, 'demo', ctx.carol.id, 'site-demo', ctx.photo)
  const expired = ctx.docs.seed('site-demo', { 'owner-id': ctx.alice.id, author: 'alice', media: ctx.photo, 'expires-at': new Date(Date.now() - 1000).toISOString() })
  const listed = await ctx.app.request(path, { headers: ctx.headers(ctx.token(ctx.alice.id)) })
  assert.equal(listed.status, 200)
  const items = (await listed.json() as { items: any[] }).items
  assert.deepEqual(new Set(items.map((item) => item.id)), new Set([own.id, bob.id]))
  assert.equal(items.find((item) => item.id === bob.id)?.isOwn, false)
  assert.equal(items.some((item) => item.id === expired.id), false)
  const query = ctx.docs.lastQuery()
  assert.ok(query.filters['owner-id'].$in.includes(ctx.alice.id)); assert.ok(query.filters['owner-id'].$in.includes(ctx.bob.id))
  assert.ok(query.filters['expires-at'].$gt)
  const seenPath = `${path}/${bob.id}/seen`, headers = ctx.headers(ctx.token(ctx.alice.id))
  for (let i = 0; i < 2; i++) assert.deepEqual(await (await ctx.app.request(seenPath, { method: 'POST', headers })).json(), { storyId: bob.id, seenByMe: true })
  const reloaded = (await (await ctx.app.request(path, { headers })).json() as { items: any[] }).items
  assert.equal(reloaded.find((item) => item.id === bob.id)?.seenByMe, true)
  assert.deepEqual(await (await ctx.app.request(`${path}/${own.id}`, { method: 'DELETE', headers })).json(), { deleted: true, storyId: own.id })
  assert.equal((await ctx.app.request(`${path}/${bob.id}`, { method: 'DELETE', headers })).status, 404)
})
test('stories reject foreign media and keep foreign-site story IDs isolated', async () => {
  const ctx = await setupStories(), mainHeaders = ctx.headers(ctx.token(ctx.alice.id)), foreignHeaders = ctx.headers(ctx.token(ctx.foreign.id, 'site-other'))
  for (const mediaId of [ctx.foreignPhoto, '00000000-0000-4000-8000-000000000099']) {
    const response = await createStory(ctx, 'demo', ctx.alice.id, 'site-demo', mediaId)
    assert.equal(response.status, 404); assert.equal(((await response.json()) as any).error.code, 'MEDIA_NOT_FOUND')
  }
  const video = await createStory(ctx, 'demo', ctx.alice.id, 'site-demo', ctx.video)
  assert.equal(video.status, 415); assert.equal(((await video.json()) as any).error.code, 'STORY_IMAGE_REQUIRED')
  const foreign = await createStory(ctx, 'foreign', ctx.foreign.id, 'site-other', ctx.foreignPhoto)
  assert.equal(foreign.status, 201)
  const foreignId = ((await foreign.json()) as { story: { id: string } }).story.id
  assert.equal((await ctx.app.request(`${base('demo')}/${foreignId}/seen`, { method: 'POST', headers: mainHeaders })).status, 404)
  assert.equal((await ctx.app.request(`${base('demo')}/${foreignId}`, { method: 'DELETE', headers: mainHeaders })).status, 404)
  assert.equal((await ctx.app.request(base('foreign'), { headers: mainHeaders })).status, 401)
  assert.equal((await ctx.app.request(base('missing'), { headers: foreignHeaders })).status, 404)
})
