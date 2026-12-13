import assert from 'node:assert/strict'
import { readVariant } from '../src/cms/media/variant-cache.js'
import { createFocalFixture, transformUrl } from './media-focal-cache.support.js'

export async function warmVariants(fixture: Awaited<ReturnType<typeof createFocalFixture>>) {
  const { app, site, target, sibling } = fixture
  const targetResponse = await app.request(transformUrl(site.slug, target.id))
  const siblingResponse = await app.request(transformUrl(site.slug, sibling.id))
  assert.equal(targetResponse.status, 200)
  assert.equal(siblingResponse.status, 200)
  assert.equal(targetResponse.headers.get('x-cache'), 'miss')
  assert.equal(siblingResponse.headers.get('x-cache'), 'miss')
  assert.equal(targetResponse.headers.get('cache-control'), 'public, max-age=31536000, immutable')
  return {
    target: Buffer.from(await targetResponse.arrayBuffer()),
    sibling: Buffer.from(await siblingResponse.arrayBuffer()),
  }
}

export async function assertRegenerated(
  fixture: Awaited<ReturnType<typeof createFocalFixture>>,
  before: { target: Buffer; sibling: Buffer },
) {
  const { app, site, target, sibling, cachePath } = fixture
  assert.equal(await readVariant(cachePath(target.storageKey)), null)
  const cachedSibling = await readVariant(cachePath(sibling.storageKey))
  assert.equal(cachedSibling !== null && Buffer.compare(cachedSibling, before.sibling) === 0, true)
  const response = await app.request(transformUrl(site.slug, target.id))
  assert.equal(response.headers.get('x-cache'), 'miss')
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(Buffer.compare(bytes, before.target) !== 0, true)
  const cachedTarget = await readVariant(cachePath(target.storageKey))
  assert.equal(cachedTarget !== null && Buffer.compare(cachedTarget, bytes) === 0, true)
  const siblingHit = await app.request(transformUrl(site.slug, sibling.id))
  assert.equal(siblingHit.headers.get('x-cache'), 'hit')
  assert.equal(Buffer.compare(Buffer.from(await siblingHit.arrayBuffer()), before.sibling), 0)
}

export function focalPatch(url: string, app: Awaited<ReturnType<typeof createFocalFixture>>['app'], x: number) {
  return app.request(url, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ focalX: x, focalY: 0.5 }),
  })
}
