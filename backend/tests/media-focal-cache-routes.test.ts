import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { withMediaDir } from './media-variant-invalidation.support.js'
import { assertRegenerated, focalPatch, warmVariants } from './media-focal-cache-http.support.js'
import {
  cmsFocalUrl, craftFocalUrl, createFocalFixture,
} from './media-focal-cache.support.js'

describe('focal changes invalidate only the media variant cache', () => {
  it('updates focal through the media route and regenerates the target bytes', async () => {
    await withMediaDir(async () => {
      const fixture = await createFocalFixture()
      const before = await warmVariants(fixture)
      const response = await focalPatch(
        cmsFocalUrl(fixture.site.slug, fixture.target.id), fixture.app, 1,
      )
      assert.equal(response.status, 200)
      assert.equal((await response.json() as { focalX: number }).focalX, 1)
      assert.ok(fixture.authScopes.includes('media:write'))
      await assertRegenerated(fixture, before)
    })
  })

  it('updates focal through Craft and regenerates the target bytes', async () => {
    await withMediaDir(async () => {
      const fixture = await createFocalFixture()
      const before = await warmVariants(fixture)
      const response = await focalPatch(
        craftFocalUrl(fixture.site.slug, fixture.target.id), fixture.app, 0,
      )
      assert.equal(response.status, 200)
      assert.equal((await response.json() as { focalX: number }).focalX, 0)
      assert.ok(fixture.authScopes.includes('media:write'))
      await assertRegenerated(fixture, before)
    })
  })
})
