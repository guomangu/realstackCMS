import assert from 'node:assert/strict'
import { readdir } from 'node:fs/promises'
import path from 'node:path'
import { describe, it } from 'node:test'
import { fileExists, withMediaDir } from './media-variant-invalidation.support.js'
import { createSiteMediaFixture, errorStatusCode } from './media-site-ownership.support.js'

const transformPath = (slug: string, mediaId: string) =>
  `/api/v1/cms/${slug}/media/${mediaId}/transform?w=4&format=png`
const focalPath = (slug: string, mediaId: string) =>
  `/api/v1/cms/${slug}/media/${mediaId}/focal`

async function assertNoMediaSideEffects(dir: string, calls: Record<string, number>) {
  assert.equal(calls.storageGet, 0)
  assert.equal(calls.imageTransform, 0)
  assert.equal(calls.updateFocal, 0)
  assert.equal(await fileExists(path.join(dir, 'variants')), false)
}
describe('site scoped media routes', () => {
  it('keeps the normal CMS transform cache behavior for ordinary media', async () => {
    await withMediaDir(async (dir) => {
      const { app, siteA, record, calls } = await createSiteMediaFixture()
      const url = transformPath(siteA.slug, record.id), first = await app.request(url), second = await app.request(url)
      assert.equal(first.status, 200); assert.equal(first.headers.get('x-cache'), 'miss'); assert.equal(second.status, 200); assert.equal(second.headers.get('x-cache'), 'hit')
      assert.equal(calls.storageGet, 1); assert.equal(calls.imageTransform, 1)
      assert.equal((await readdir(path.join(dir, 'variants'))).length, 1)
    })
  })
  it('keeps ordinary raw media public but blocks story scoped raw and transforms before storage/cache reads', async () => {
    await withMediaDir(async (dir) => {
      const { app, siteA, record, calls, media } = await createSiteMediaFixture()
      const rawPath = `/api/v1/media/${record.storageKey}`
      const ordinary = await app.request(rawPath)
      assert.equal(ordinary.status, 200); assert.equal(ordinary.headers.get('content-type'), 'image/png')
      calls.storageGet = 0
      await media.markStoryScoped(record.id)
      const responses = await Promise.all([
        app.request(rawPath), app.request(transformPath(siteA.slug, record.id)),
        app.request(`/api/v1/render/${siteA.slug}/media/${record.id}/transform?w=4&h=4`),
      ])
      for (const response of responses) assert.equal(response.status, 404)
      assert.deepEqual(await errorStatusCode(responses[0]!), { status: 404, code: 'MEDIA_NOT_FOUND' })
      await assertNoMediaSideEffects(dir, calls)
    })
  })

  it('rejects cross-site and unknown-site transforms before image work', async () => {
    await withMediaDir(async (dir) => {
      const fixture = await createSiteMediaFixture()
      const { app, siteA, siteB, record, calls } = fixture
      const mismatch = await app.request(transformPath(siteB.slug, record.id))
      assert.equal(mismatch.status, 404)
      const missing = await app.request(transformPath(siteA.slug, 'missing-media'))
      const mismatchError = await errorStatusCode(mismatch)
      assert.deepEqual(mismatchError, await errorStatusCode(missing))
      assert.deepEqual(mismatchError, { status: 404, code: 'MEDIA_NOT_FOUND' })
      await assertNoMediaSideEffects(dir, calls)

      const unknown = await app.request(transformPath('unknown-site', record.id))
      assert.deepEqual(await errorStatusCode(unknown), { status: 404, code: 'SITE_NOT_FOUND' })
      await assertNoMediaSideEffects(dir, calls)

      const allowed = await app.request(transformPath(siteA.slug, record.id))
      assert.equal(allowed.status, 200)
      assert.equal(allowed.headers.get('x-cache'), 'miss')
      assert.equal(calls.storageGet, 1)
      assert.equal(calls.imageTransform, 1)
      assert.equal((await readdir(path.join(dir, 'variants'))).length, 1)
    })
  })

  it('rejects cross-site and unknown-site focal updates before mutation', async () => {
    await withMediaDir(async (dir) => {
      const { app, siteA, siteB, record, calls, authorizerScopes } = await createSiteMediaFixture()
      const init = {
        method: 'PATCH',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ focalX: 0.25, focalY: 0.75 }),
      }
      const mismatch = await app.request(focalPath(siteB.slug, record.id), init)
      assert.equal(mismatch.status, 404)
      const missing = await app.request(focalPath(siteA.slug, 'missing-media'), init)
      const mismatchError = await errorStatusCode(mismatch)
      assert.deepEqual(mismatchError, await errorStatusCode(missing))
      assert.deepEqual(mismatchError, { status: 404, code: 'MEDIA_NOT_FOUND' })
      await assertNoMediaSideEffects(dir, calls)

      const unknown = await app.request(focalPath('unknown-site', record.id), init)
      assert.deepEqual(await errorStatusCode(unknown), { status: 404, code: 'SITE_NOT_FOUND' })
      await assertNoMediaSideEffects(dir, calls)

      const allowed = await app.request(focalPath(siteA.slug, record.id), init)
      assert.equal(allowed.status, 200)
      assert.equal(calls.updateFocal, 1)
      assert.equal(authorizerScopes.at(-1), 'media:write')
      assert.equal(calls.storageGet, 0)
      assert.equal(calls.imageTransform, 0)
    })
  })
})
