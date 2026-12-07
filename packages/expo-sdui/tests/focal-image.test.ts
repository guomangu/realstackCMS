import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { buildFocalSrcset } from '../src/focal-image.mjs'

test('builds ordered relative srcset values while preserving query and hash', () => {
  assert.equal(
    buildFocalSrcset('/img?quality=80#top', { focalX: 0.2, focalY: 0.8, widths: [640, 320, 640] }),
    '/img?quality=80&w=320&focalX=0.2&focalY=0.8#top 320w, /img?quality=80&w=640&focalX=0.2&focalY=0.8#top 640w',
  )
})
test('handles defaults, clamps points, and ignores invalid widths', () => {
  assert.equal(buildFocalSrcset('/img', { widths: [200] }), '/img?w=200&focalX=0.5&focalY=0.5 200w')
  assert.equal(buildFocalSrcset('/img', { focalX: 4, focalY: -1, widths: [320] }), '/img?w=320&focalX=1&focalY=0 320w')
  assert.equal(buildFocalSrcset('/img', { focalX: 'bad', widths: [-1, 0, 120.5] }), '')
})
test('handles absolute URLs and empty media URLs', () => {
  assert.equal(buildFocalSrcset('', { widths: [100] }), '')
  assert.equal(buildFocalSrcset('https://cdn.test/a.jpg', { widths: [100] }), 'https://cdn.test/a.jpg?w=100&focalX=0.5&focalY=0.5 100w')
})
