import assert from 'node:assert/strict'
import test from 'node:test'
import { MAX_MEDIA_BYTES } from '../src/cms/media/media-service.js'
import { setupStories } from './helpers/social-stories-api.js'

const base = '/api/v1/public/demo/social/stories'
const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3])
function storyForm(file = new File([png], 'photo.png', { type: 'image/png' })) {
  const form = new FormData()
  form.append('file', file); form.append('caption', 'Moment du jour')
  form.append('owner-id', 'spoofed-owner'); form.append('siteId', 'spoofed-site')
  return form
}
test('multipart story upload derives owner and site from the visitor session', async () => {
  const ctx = await setupStories(), response = await ctx.app.request(base, {
    method: 'POST', headers: { authorization: `Bearer ${ctx.token(ctx.alice.id)}` }, body: storyForm(),
  })
  assert.equal(response.status, 201)
  const { story } = await response.json() as { story: Record<string, any> }
  assert.equal(story.authorId, ctx.alice.id); assert.equal(story.author, 'alice')
  assert.equal(story.caption, 'Moment du jour'); assert.equal(story.isOwn, true)
  const mediaUrl = new URL(story.media, 'http://local.test')
  assert.equal(mediaUrl.pathname, `${base}/${story.id}/media`)
  assert.match(mediaUrl.searchParams.get('sig') ?? '', /^[a-f0-9]{64}$/)
  assert.ok(Math.abs(Date.parse(story.expiresAt) - Date.now() - 86_400_000) < 10_000)
  assert.equal(ctx.photoUploads.inputs[0].siteId, 'site-demo')
  assert.deepEqual(ctx.photoUploads.inputs[0].buffer, png)
  assert.deepEqual(ctx.photoUploads.afterPublish, ['upload-1'])
  assert.deepEqual(ctx.photoUploads.rollback, [])
})
test('multipart requires a visitor session and processing enqueue failure keeps the published story', async () => {
  const ctx = await setupStories({ failAfterPublish: true })
  assert.equal((await ctx.app.request(base, { method: 'POST', body: storyForm() })).status, 401)
  assert.deepEqual(ctx.photoUploads.inputs, [])
  const response = await ctx.app.request(base, { method: 'POST', headers: { authorization: `Bearer ${ctx.token(ctx.alice.id)}` }, body: storyForm() })
  assert.equal(response.status, 201); assert.equal(ctx.docs.count(), 1)
  assert.deepEqual(ctx.photoUploads.rollback, [])
  assert.deepEqual(ctx.photoUploads.afterPublish, ['upload-1'])
})
test('failed multipart publish removes the draft and only the newly uploaded media', async () => {
  const ctx = await setupStories({ failPublish: true }), response = await ctx.app.request(base, {
    method: 'POST', headers: { authorization: `Bearer ${ctx.token(ctx.alice.id)}` }, body: storyForm(),
  })
  assert.equal(response.status, 500); assert.equal(ctx.docs.count(), 0)
  assert.deepEqual(ctx.photoUploads.rollback, ['upload-1'])
  assert.deepEqual(ctx.photoUploads.afterPublish, [])
  assert.equal(ctx.uploaded.size, 0)
})
test('legacy mediaId publication never rolls back a pre-existing shared asset', async () => {
  const ctx = await setupStories({ failPublish: true })
  const response = await ctx.app.request(base, { method: 'POST', headers: ctx.headers(ctx.token(ctx.alice.id)), body: JSON.stringify({ mediaId: ctx.photo }) })
  assert.equal(response.status, 500); assert.deepEqual(ctx.photoUploads.rollback, ['upload-1'])
  assert.ok(await ctx.media.findById(ctx.photo))
  assert.equal(ctx.mediaRecords.get(ctx.photo)?.variants.storyScoped, undefined)
  assert.equal(ctx.mediaRecords.has('upload-1'), false)
})
test('multipart rejects an oversized file before upload and bounds a body without Content-Length', async () => {
  const ctx = await setupStories(), headers = { authorization: `Bearer ${ctx.token(ctx.alice.id)}` }
  const fileOverLimit = new File([Buffer.alloc(MAX_MEDIA_BYTES + 1)], 'big.png', { type: 'image/png' })
  const fileResponse = await ctx.app.request(base, { method: 'POST', headers, body: storyForm(fileOverLimit) })
  assert.equal(fileResponse.status, 413); assert.deepEqual(ctx.photoUploads.inputs, [])
  const huge = new FormData()
  huge.append('file', new File([Buffer.alloc(MAX_MEDIA_BYTES + 128 * 1024)], 'huge.png', { type: 'image/png' }))
  const request = new Request(`http://localhost${base}`, { method: 'POST', headers, body: huge })
  assert.equal(request.headers.has('content-length'), false)
  const bodyResponse = await ctx.app.fetch(request)
  assert.equal(bodyResponse.status, 413); assert.deepEqual(ctx.photoUploads.inputs, [])
})
