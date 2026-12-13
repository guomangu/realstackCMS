import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { readVariant } from '../src/cms/media/variant-cache.js'
import { withMediaDir } from './media-variant-invalidation.support.js'
import { focalPatch, warmVariants } from './media-focal-cache-http.support.js'
import {
  cmsFocalUrl, createFocalFixture, transformUrl, craftFocalUrl,
} from './media-focal-cache.support.js'

describe('failed focal updates preserve cached variants', () => {
  it('keeps target and sibling variants after either database update fails', async () => {
    await withMediaDir(async () => {
      const fixture = await createFocalFixture()
      const before = await warmVariants(fixture)
      fixture.failUpdateFocal(true)
      const urls = [
        cmsFocalUrl(fixture.site.slug, fixture.target.id),
        craftFocalUrl(fixture.site.slug, fixture.target.id),
      ]
      for (const url of urls) {
        const response = await focalPatch(url, fixture.app, 1)
        assert.equal(response.status, 500)
        const targetCache = await readVariant(fixture.cachePath(fixture.target.storageKey))
        const siblingCache = await readVariant(fixture.cachePath(fixture.sibling.storageKey))
        assert.equal(targetCache !== null && Buffer.compare(targetCache, before.target) === 0, true)
        assert.equal(siblingCache !== null && Buffer.compare(siblingCache, before.sibling) === 0, true)
      }
      const targetHit = await fixture.app.request(transformUrl(fixture.site.slug, fixture.target.id))
      const siblingHit = await fixture.app.request(transformUrl(fixture.site.slug, fixture.sibling.id))
      assert.equal(targetHit.headers.get('x-cache'), 'hit')
      assert.equal(siblingHit.headers.get('x-cache'), 'hit')
      assert.equal(Buffer.compare(Buffer.from(await targetHit.arrayBuffer()), before.target), 0)
      assert.equal(Buffer.compare(Buffer.from(await siblingHit.arrayBuffer()), before.sibling), 0)
      assert.equal(fixture.calls.focalUpdates, 2)
      assert.deepEqual(fixture.authScopes, ['media:write', 'media:write'])
    })
  })
})
