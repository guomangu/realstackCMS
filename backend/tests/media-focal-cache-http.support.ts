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
  assertFreshHeaders(targetResponse)
  assertFreshHeaders(siblingResponse)
  const targetEtag = strongEtag(targetResponse)
  const siblingEtag = strongEtag(siblingResponse)
  const conditional = await app.request(transformUrl(site.slug, target.id), {
    headers: { 'if-none-match': targetEtag },
  })
  assert.equal(conditional.status, 304)
  assertFreshHeaders(conditional)
  assert.equal(conditional.headers.get('x-cache'), 'hit')
  assert.equal(conditional.headers.get('etag'), targetEtag)
  assert.equal(strongEtag(conditional), targetEtag)
  assert.equal((await conditional.arrayBuffer()).byteLength, 0)
  return {
    target: Buffer.from(await targetResponse.arrayBuffer()),
    sibling: Buffer.from(await siblingResponse.arrayBuffer()),
    targetEtag, siblingEtag,
  }
}

export async function assertRegenerated(
  fixture: Awaited<ReturnType<typeof createFocalFixture>>,
  before: { target: Buffer; sibling: Buffer; targetEtag: string; siblingEtag: string },
) {
  const { app, site, target, sibling, cachePath } = fixture
  assert.equal(await readVariant(cachePath(target.storageKey)), null)
  const cachedSibling = await readVariant(cachePath(sibling.storageKey))
  assert.equal(cachedSibling !== null && Buffer.compare(cachedSibling, before.sibling) === 0, true)
  const response = await app.request(transformUrl(site.slug, target.id), {
    headers: { 'if-none-match': before.targetEtag },
  })
  assert.equal(response.status, 200)
  assert.equal(response.headers.get('x-cache'), 'miss')
  assertFreshHeaders(response)
  const etag = strongEtag(response)
  assert.notEqual(etag, before.targetEtag)
  const bytes = Buffer.from(await response.arrayBuffer())
  assert.equal(Buffer.compare(bytes, before.target) !== 0, true)
  const cachedTarget = await readVariant(cachePath(target.storageKey))
  assert.equal(cachedTarget !== null && Buffer.compare(cachedTarget, bytes) === 0, true)
  const revalidated = await app.request(transformUrl(site.slug, target.id), {
    headers: { 'if-none-match': etag },
  })
  assert.equal(revalidated.status, 304)
  assertFreshHeaders(revalidated)
  assert.equal(revalidated.headers.get('x-cache'), 'hit')
  assert.equal(revalidated.headers.get('etag'), etag)
  assert.equal((await revalidated.arrayBuffer()).byteLength, 0)
  const siblingRevalidated = await app.request(transformUrl(site.slug, sibling.id), {
    headers: { 'if-none-match': before.siblingEtag },
  })
  assert.equal(siblingRevalidated.status, 304)
  assertFreshHeaders(siblingRevalidated)
  assert.equal(siblingRevalidated.headers.get('etag'), before.siblingEtag)
  assert.equal(siblingRevalidated.headers.get('x-cache'), 'hit')
  assert.equal((await siblingRevalidated.arrayBuffer()).byteLength, 0)
}

function strongEtag(response: Response): string {
  const etag = response.headers.get('etag') ?? ''
  assert.match(etag, /^"[a-f0-9]{64}"$/)
  return etag
}

function assertFreshHeaders(response: Response): void {
  assert.equal(response.headers.get('cache-control'), 'public, max-age=0, must-revalidate')
}

export function focalPatch(url: string, app: Awaited<ReturnType<typeof createFocalFixture>>['app'], x: number) {
  return app.request(url, {
    method: 'PATCH',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ focalX: x, focalY: 0.5 }),
  })
}
