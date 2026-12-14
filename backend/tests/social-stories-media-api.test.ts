import assert from 'node:assert/strict'
import { createHmac } from 'node:crypto'
import test from 'node:test'
import { setupStories } from './helpers/social-stories-api.js'
import { signStoryMedia } from '../src/routes/cms-public-social-story-helpers.js'

const base = '/api/v1/public/demo/social/stories'
async function createResponse(ctx: Awaited<ReturnType<typeof setupStories>>, mediaId = ctx.photo) {
  const form = new FormData()
  form.set('file', new File([`file:${mediaId}`], 'photo.png', { type: 'image/png' }))
  const response = await ctx.app.request(base, { method: 'POST', headers: { authorization: `Bearer ${ctx.token(ctx.alice.id)}` }, body: form })
  assert.equal(response.status, 201)
  return response
}
async function create(ctx: Awaited<ReturnType<typeof setupStories>>, mediaId = ctx.photo) {
  return ((await createResponse(ctx, mediaId).then((response) => response.json())) as { story: { id: string; media: string; expiresAt: string; mediaId?: string } }).story
}
function storySignature(ctx: Awaited<ReturnType<typeof setupStories>>, storyId: string, mediaId: string, expiresAt: string) {
  return signStoryMedia(ctx.secret, 'site-demo', storyId, mediaId, expiresAt)
}

test('active Story media is HMAC-signed and delivered no-store only through its published Story', async () => {
  const ctx = await setupStories(), published = await createResponse(ctx), story = (await published.json() as { story: { id: string; media: string; expiresAt: string } }).story, link = new URL(story.media, 'http://local.test')
  assert.equal(published.headers.get('cache-control'), 'no-store')
  assert.equal(link.pathname, `${base}/${story.id}/media`)
  const mediaId = [...ctx.uploaded.keys()][0]!
  const expected = createHmac('sha256', ctx.secret).update(['story-media:v1', 'site-demo', story.id, mediaId, story.expiresAt].join('\0')).digest('hex')
  assert.equal(link.searchParams.get('sig'), expected)
  const list = await ctx.app.request(base, { headers: ctx.headers(ctx.token(ctx.alice.id)) })
  assert.equal(list.status, 200); assert.equal(list.headers.get('cache-control'), 'no-store')
  const delivered = await ctx.app.request(story.media)
  assert.equal(delivered.status, 200); assert.equal(delivered.headers.get('cache-control'), 'no-store')
  assert.equal(delivered.headers.get('content-type'), 'image/png'); assert.equal(await delivered.text(), 'story-image-bytes')
  assert.equal(ctx.mediaCalls.storageGet, 1)
})

test('altered signatures, wrong-site access, expiry, unpublish and delete do not read storage', async () => {
  const ctx = await setupStories(), active = await create(ctx), activeUrl = new URL(active.media, 'http://local.test')
  const signedValue = activeUrl.searchParams.get('sig')!
  activeUrl.searchParams.set('sig', `${signedValue[0] === '0' ? '1' : '0'}${signedValue.slice(1)}`)
  const altered = await ctx.app.request(activeUrl.pathname + activeUrl.search)
  assert.equal(altered.status, 404); assert.equal(altered.headers.get('cache-control'), 'no-store')
  const good = new URL(active.media, 'http://local.test')
  assert.equal((await ctx.app.request(`/api/v1/public/foreign/social/stories/${active.id}/media?sig=${good.searchParams.get('sig')}`)).status, 404)
  const expiredAt = new Date(Date.now() - 1000).toISOString(), expired = ctx.docs.seed('site-demo', { 'owner-id': ctx.alice.id, media: ctx.photo, 'expires-at': expiredAt })
  const expiryResponse = await ctx.app.request(`${base}/${expired.id}/media?sig=${storySignature(ctx, expired.id, ctx.photo, expiredAt)}`)
  assert.equal(expiryResponse.status, 404); assert.equal(expiryResponse.headers.get('cache-control'), 'no-store')
  const foreign = ctx.docs.seed('site-demo', { 'owner-id': ctx.alice.id, media: ctx.foreignPhoto, 'expires-at': new Date(Date.now() + 60_000).toISOString() })
  assert.equal((await ctx.app.request(`${base}/${foreign.id}/media?sig=${storySignature(ctx, foreign.id, ctx.foreignPhoto, String(foreign.data['expires-at']))}`)).status, 404)
  const unpublishedAt = new Date(Date.now() + 60_000).toISOString(), unpublished = ctx.docs.seed('site-demo', { 'owner-id': ctx.alice.id, media: ctx.photo, 'expires-at': unpublishedAt })
  unpublished.status = 'draft'
  assert.equal((await ctx.app.request(`${base}/${unpublished.id}/media?sig=${storySignature(ctx, unpublished.id, ctx.photo, unpublishedAt)}`)).status, 404)
  const deleted = await create(ctx)
  assert.equal((await ctx.app.request(`${base}/${deleted.id}`, { method: 'DELETE', headers: ctx.headers(ctx.token(ctx.alice.id)) })).status, 200)
  assert.equal((await ctx.app.request(deleted.media)).status, 404)
  assert.equal(ctx.mediaCalls.storageGet, 0)
})

test('legacy mediaId publication makes a marked copy and preserves the existing source', async () => {
  const ctx = await setupStories(), response = await ctx.app.request(base, { method: 'POST', headers: ctx.headers(ctx.token(ctx.alice.id)), body: JSON.stringify({ mediaId: ctx.photo }) })
  assert.equal(response.status, 201)
  const clonedId = [...ctx.uploaded.keys()][0]!
  assert.equal(ctx.mediaRecords.get(ctx.photo)?.variants.storyScoped, undefined)
  assert.equal(ctx.mediaRecords.get(clonedId)?.variants.storyScoped, true)
  assert.equal(ctx.mediaCalls.storageGet, 1)
})

test('legacy Story media shared with another document remains signed and its original media remains readable', async () => {
  const ctx = await setupStories()
  ctx.docs.seedShared('site-demo', { media: ctx.photo })
  const legacy = ctx.docs.seed('site-demo', { 'owner-id': ctx.alice.id, author: ctx.alice.username, media: ctx.photo, 'expires-at': new Date(Date.now() + 60_000).toISOString() })
  const list = await ctx.app.request(base, { headers: ctx.headers(ctx.token(ctx.alice.id)) })
  const item = ((await list.json()) as { items: { id: string; media: string }[] }).items.find((story) => story.id === legacy.id)!
  const response = await ctx.app.request(item.media)
  assert.equal(response.status, 200); assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal(ctx.mediaRecords.get(ctx.photo)?.variants.storyScoped, undefined)
  assert.equal(ctx.mediaCalls.storageGet, 1)
})
