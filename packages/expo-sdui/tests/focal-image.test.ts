import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { buildFocalSrcset } from '../src/focal-image.mjs'

test('builds ordered focal srcset entries and removes duplicate widths', () => {
  assert.equal(
    buildFocalSrcset('/img?quality=80', { focalX: 0.2, focalY: 0.8, widths: [640, 320, 640] }),
    '/img?quality=80&w=320&focalX=0.2&focalY=0.8 320w, /img?quality=80&w=640&focalX=0.2&focalY=0.8 640w',
  )
})
test('clamps focal points and ignores invalid widths', () => {
  assert.equal(buildFocalSrcset('/img', { focalX: 4, widths: [-1, 0, 120.5] }), '')
})
