import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { reorderItems, resolveThemePaletteWithCustom } from '../src/reorder-theme.mjs'

describe('reorder and custom theme helpers', () => {
  it('swaps immutably with bounds guards', () => {
    const items = ['a', 'b', 'c']
    assert.deepEqual(reorderItems(items, 1, 1), ['a', 'c', 'b'])
    assert.notEqual(reorderItems(items, 1, 1), items)
    assert.equal(reorderItems(items, 0, -1), items)
  })
  it('applies site colors over selected palette defaults', () => {
    assert.deepEqual(resolveThemePaletteWithCustom('dark', { colors: { accent: 'plum' }, background: 'black' }), {
      background: 'black', surface: '#111827', text: '#f9fafb', border: '#273244', accent: 'plum',
    })
  })
})
