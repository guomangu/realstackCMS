import assert from 'node:assert/strict'
import { test } from 'node:test'
import { normalizeCanvasResult } from '../src/client.js'
import { resolveCanvasHref, extractCardSummary, extractExposedFilterValues, filterLoopItems, resolveContainerStyle, normalizeBreadcrumbs, cloneCanvasSubtree, matchesRegionVisibility, buildMediaTransformUrl } from '../src/canvas-widgets.js'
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
test('VisualQuery exposed filters extract unique values and filter category or custom fields', () => {
  const rows = [{ category: 'News', city: 'Paris' }, { category: 'News', city: 'Lyon' }, { category: 'Sport', city: 'Paris' }, { category: '', city: '' }]
  assert.deepEqual(extractExposedFilterValues(rows), ['News', 'Sport'])
  assert.deepEqual(extractExposedFilterValues(rows, 'city'), ['Paris', 'Lyon'])
  assert.deepEqual(filterLoopItems(rows, 'category', 'News'), rows.slice(0, 2))
  assert.deepEqual(filterLoopItems(rows, 'city', 'Paris'), [rows[0], rows[2]])
  assert.deepEqual(filterLoopItems(rows, 'category', 'Tous'), rows)
})
test('container styles clamp dimensions and validate alignment', () => {
  assert.deepEqual(resolveContainerStyle({ gap: 100, padding: -2, alignItems: 'center' }), { gap: 64, padding: 0, alignItems: 'center' })
  assert.deepEqual(resolveContainerStyle({ gap: 12, padding: 8, align: 'flex-start' }), { gap: 12, padding: 8, alignItems: 'flex-start' })
  assert.deepEqual(resolveContainerStyle({ gap: 12, padding: 8, alignItems: 'baseline' }), { gap: 12, padding: 8 })
})
test('breadcrumbs include site-scoped hrefs', () => {
  assert.deepEqual(normalizeBreadcrumbs('demo', [{ label: 'Home', path: '/' }, { label: 'Articles', path: '/articles' }, { label: 'External', path: 'https://example.com' }]), [
    { label: 'Home', path: '/', href: '/s/demo' },
    { label: 'Articles', path: '/articles', href: '/s/demo/articles' },
    { label: 'External', path: 'https://example.com', href: 'https://example.com' },
  ])
})
test('cloning a Canvas subtree assigns recursive fresh IDs without mutating source', () => {
  const source = { id: 'root', children: [{ id: 'child', children: [{ id: 'leaf' }] }], slots: { items: [{ id: 'slot-child' }] } }
  const clone = cloneCanvasSubtree(source, 'copy')
  assert.deepEqual(clone, { id: 'root-copy', children: [{ id: 'child-copy-1', children: [{ id: 'leaf-copy-1-1' }] }], slots: { items: [{ id: 'slot-child-copy-items-1' }] } })
  assert.equal(source.children[0].id, 'child')
  assert.equal(source.slots.items[0].id, 'slot-child')
  assert.notEqual(clone.children, source.children)
})
test('region visibility honors include and exclude paths', () => {
  assert.equal(matchesRegionVisibility('/articles/a'), true)
  assert.equal(matchesRegionVisibility('/articles/a', { includePaths: ['/articles'] }), true)
  assert.equal(matchesRegionVisibility('/articles-old/a', { includePaths: ['/articles'] }), false)
  assert.equal(matchesRegionVisibility('/', { includePaths: ['/'] }), true)
  assert.equal(matchesRegionVisibility('/articles', { includePaths: ['/'] }), false)
  assert.equal(matchesRegionVisibility('/articles/a', { includePaths: ['/articles/a', '/news'] }), true)
  assert.equal(matchesRegionVisibility('/private', { includePaths: ['/articles/a'] }), false)
  assert.equal(matchesRegionVisibility('/articles/a', { excludePaths: ['/articles/a'] }), false)
  assert.equal(matchesRegionVisibility('/articles/a', { includePaths: ['/articles/a'], excludePaths: ['/articles/a'] }), false)
})
test('media transform params preserve existing query, relative path, and hash', () => {
  assert.equal(buildMediaTransformUrl('/media/image.jpg?token=a#preview', { preset: 'card', width: 320, height: 180, format: 'webp' }), '/media/image.jpg?token=a&preset=card&w=320&h=180&format=webp#preview')
  assert.equal(buildMediaTransformUrl('image.jpg', { preset: '  ', format: 'avif' }), 'image.jpg?format=avif')
})
test('Canvas slots.items become children and builtin aliases normalize', () => {
  const tree = normalizeCanvasResult({ resolvedTree: { component: 'ui.stack_container', slots: { items: [{ component: 'ui.heading_text' }, { component: 'ui.cta_button' }] }, loopItems: [{ id: 1 }] } })
  assert.equal(tree.type, 'Stack')
  assert.deepEqual(tree.children?.map((node) => node.type), ['HeadingText', 'CtaButton'])
  assert.deepEqual(tree.props.loopItems, [{ id: 1 }])
})
