import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeCanvasResult } from '../src/client.js'
test('Canvas resolvedTree and globalRegions normalize to SDUI nodes', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'Screen', children: [{ component: 'ContentCard', props: { title: 'Canvas' } }] }, globalRegions: { header: [{ component: 'HorizontalCarousel', props: {} }] } })
  assert.equal(tree.children?.[0]?.type, 'ContentCard')
  assert.equal(tree.globalRegions?.header?.[0]?.type, 'HorizontalCarousel')
})
