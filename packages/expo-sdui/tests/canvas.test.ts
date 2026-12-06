import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeCanvasResult } from '../src/client.js'
test('Canvas resolvedTree and globalRegions normalize to SDUI nodes', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'Screen', children: [{ component: 'ui.content_card', resolvedProps: { title: 'Canvas' } }] }, globalRegions: { header: [[{ component: 'ui.horizontal_carousel', props: {} }], [{ component: 'core.visual_query', props: {} }]] } })
  assert.equal(tree.children?.[0]?.type, 'ContentCard')
  assert.equal(tree.globalRegions?.header?.[0]?.type, 'HorizontalCarousel')
  assert.equal(tree.globalRegions?.header?.[1]?.type, 'VisualQueryList')
})
test('Canvas slots.items become children and builtin aliases normalize', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'ui.stack_container', slots: { items: [{ component: 'ui.heading_text' }, { component: 'ui.cta_button' }] }, loopItems: [{ id: 1 }] } })
  assert.equal(tree.type, 'Stack')
  assert.deepEqual(tree.children?.map((node) => node.type), ['HeadingText', 'CtaButton'])
  assert.deepEqual(tree.props.loopItems, [{ id: 1 }])
})
