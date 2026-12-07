import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import { interpolateCanvasTreeVars } from '../src/canvas-vars.mjs'

describe('interpolateCanvasTreeVars', () => {
  it('recursively interpolates all canvas structures without mutating input', () => {
    const source = { props: { title: '{{var.brand}}' }, resolvedProps: { text: '{{var.brand}}!' }, slots: { items: [{ children: [{ props: { name: '{{var.name}}' } }] }] } }
    const result = interpolateCanvasTreeVars(source, { brand: 'A&B', name: 'Ada' })
    assert.deepEqual(result, { props: { title: 'A&B' }, resolvedProps: { text: 'A&B!' }, slots: { items: [{ children: [{ props: { name: 'Ada' } }] }] } })
    assert.equal(source.props.title, '{{var.brand}}')
  })
  it('blocks prototype keys in paths and object copies', () => {
    const source = JSON.parse('{"__proto__":{"polluted":true},"title":"{{var.constructor.prototype}}"}')
    assert.deepEqual(interpolateCanvasTreeVars(source, {}), { title: '{{var.constructor.prototype}}' })
    assert.equal({}.polluted, undefined)
  })
})
