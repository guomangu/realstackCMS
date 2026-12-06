import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeCanvasResult } from '../src/client.js'
import { resolveCanvasHref, extractCardSummary } from '../src/canvas-widgets.js'
import { DEFAULT_COMPONENTS } from '../src/registry.js'
test('Canvas resolvedTree and globalRegions normalize to SDUI nodes', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'Screen', children: [{ component: 'ui.content_card', resolvedProps: { title: 'Canvas' } }] }, globalRegions: { header: [[{ component: 'ui.horizontal_carousel', props: {} }], [{ component: 'core.visual_query', props: {} }]] } })
  assert.equal(tree.children?.[0]?.type, 'ContentCard')
  assert.equal(tree.globalRegions?.header?.[0]?.type, 'HorizontalCarousel')
  assert.equal(tree.globalRegions?.header?.[1]?.type, 'VisualQueryList')
})
test('Canvas href, card summary, and widget defaults normalize', () => {
  assert.equal(resolveCanvasHref('demo', '/articles/a'), '/s/demo/articles/a')
  assert.equal(resolveCanvasHref('demo', 'https://example.com/a'), 'https://example.com/a')
  assert.deepEqual(extractCardSummary({ title: 'A', description: 'B', href: '/articles/a' }), { title: 'A', summary: 'B', href: '/articles/a' })
  for (const name of ['HeadingText', 'CtaButton', 'BadgeChip', 'MediaBanner']) assert.ok(name in DEFAULT_COMPONENTS)
})
test('Canvas slots.items become children and builtin aliases normalize', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'ui.stack_container', slots: { items: [{ component: 'ui.heading_text' }, { component: 'ui.cta_button' }] }, loopItems: [{ id: 1 }] } })
  assert.equal(tree.type, 'Stack')
  assert.deepEqual(tree.children?.map((node) => node.type), ['HeadingText', 'CtaButton'])
  assert.deepEqual(tree.props.loopItems, [{ id: 1 }])
})
