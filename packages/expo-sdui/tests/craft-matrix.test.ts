import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { normalizeMatrixBlocks } from '../src/craft-matrix.mjs'

test('matrix preserves all supported block types and props', () => {
  const types = ['heading_text', 'image_gallery', 'quote', 'kpi_grid', 'cta_banner', 'rich_embed']
  const result = normalizeMatrixBlocks(types.map((type, id) => ({ type, id: String(id), props: { id } })))
  assert.deepEqual(result.map((block) => block.type), types)
  assert.deepEqual(result[0], { type: 'heading_text', id: '0', props: { id: 0 } })
})
test('matrix accepts envelopes and normalizes invalid properties', () => {
  assert.deepEqual(normalizeMatrixBlocks({ blocks: [{ type: 'quote', props: [], id: 3 }] }), [{ type: 'quote', props: {} }])
})
test('matrix rejects unsupported and malformed values', () => {
  assert.deepEqual(normalizeMatrixBlocks(null), [])
  assert.deepEqual(normalizeMatrixBlocks({}), [])
  assert.deepEqual(normalizeMatrixBlocks({ blocks: 'invalid' }), [])
  assert.deepEqual(normalizeMatrixBlocks([null, 'quote', [], { type: 'other' }]), [])
})
