import test from 'node:test'
import assert from 'node:assert/strict'
import { validateCanvasTree } from '../src/cms/canvas/canvas-validator.js'
import { evaluateCanvasTree } from '../src/cms/canvas/canvas-evaluator.js'
import { renderCodeTemplate } from '../src/cms/canvas/code-template.js'
import { createApp } from '../src/app.js'
import { createMemoryCanvasStore } from '../src/cms/canvas/canvas-store.memory.js'
import { createMemoryStores } from './helpers/memory-stores.js'
import { renderCanvasNodes } from '../src/cms/pages/ssr-canvas-html.js'
import { callCanvasMcp } from '../src/mcp/mcp-canvas-tools.js'
import { createMemoryPresentationStores } from './helpers/memory-presentation-stores.js'
test('canvas contracts reject illegal slots and accept carousel query card tree', async () => {
  const tree = [{ component: 'ui.horizontal_carousel', slots: { items: [{ component: 'core.visual_query', props: { limit: { type: 'static', value: 3 } }, slots: { itemTemplate: [{ component: 'ui.content_card', props: { title: { type: 'loop_item', field: 'title' } } }] } }] } }]
  assert.deepEqual(validateCanvasTree(tree), [])
  assert.match(validateCanvasTree([{ component: 'ui.horizontal_carousel', slots: { items: [{ component: 'ui.heading_text' }] } }])[0]!, /not allowed/)
  const out = await evaluateCanvasTree(tree, { query: async () => [{ title: 'a' }, { title: 'b' }, { title: 'c' }, { title: 'd' }] })
  assert.equal(out[0]!.slots.items![0]!.slots.items![0]!.props.title, 'a')
  assert.equal(out[0]!.slots.items![0]!.slots.items!.length, 3)
})
test('code templates interpolate escaped properties without executing code', () => assert.equal(renderCodeTemplate('<b>{{title}}</b>', { title: '<x>' }), '<b>&lt;x&gt;</b>'))
test('normalizes binding contracts and resolves nested dotted paths', async () => {
  const tree = [{ componentId: 'ui.content_card', props: { title: { source: 'loop_item', path: 'fields.title' }, image: { type: 'route_entity', field: 'data.cover.url' }, href: { source: 'route_param', param: 'slug' } } }]
  const result = await evaluateCanvasTree(tree, { routeEntity: { data: { cover: { url: '/a.png' } } }, routeParams: { slug: '/article' }, query: async () => [] })
  assert.equal(result[0]!.props.image, '/a.png'); assert.equal(result[0]!.props.href, '/article')
  const nested = await evaluateCanvasTree([{ type: 'core.visual_query', props: { limit: 1 }, slots: { itemTemplate: [{ type: 'ui.content_card', props: { title: { source: 'data', path: 'fields.title' } } }] } }], { query: async () => [{ data: { title: 'nested' } }] })
  assert.equal(nested[0]!.children[0]!.props.title, 'nested')
  const pascal = [{ id: 'c1', type: 'HorizontalCarousel', props: { columns: 3 }, slots: { items: [{ id: 'q1', type: 'VisualQueryList', props: { entityUid: 'article', filterLogic: 'ET', limit: 6, viewMode: 'Carte' }, slots: { itemTemplate: [{ id: 'k1', type: 'ContentCard', props: { title: { source: 'data', path: 'loop_item.title' } } }] } }] } }]
  assert.deepEqual(validateCanvasTree(pascal), [])
  const evalPascal = await evaluateCanvasTree(pascal, { query: async () => [{ title: 'Pascal OK' }] })
  assert.equal(evalPascal[0]!.slots.items![0]!.slots.items![0]!.props.title, 'Pascal OK')
  assert.equal(validateCanvasTree([{ type: 'core.visual_query', slots: { itemTemplate: [{ type: 'ui.heading_text' }] } }]).length, 0)
})
test('canvas HTTP CRUD, validation and preview routes are live', async () => {
  const stores = createMemoryStores(), canvas = createMemoryCanvasStore(); await stores.sites.create({ slug: 'canvas-site', name: 'Canvas' })
  const app = createApp({ canvas: { sites: stores.sites, store: canvas, preview: async () => [{ data: { title: 'A' } }, { data: { title: 'B' } }] } }), base = '/api/v1/admin/sites/canvas-site'
  const req = (path: string, method: string, body?: unknown) => app.request(base + path, { method, headers: { 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  assert.equal((await req('/canvas-components', 'POST', { uid: 'custom.card', name: 'Card' })).status, 201)
  assert.equal((await req('/canvas-components', 'GET')).status, 200)
  assert.equal((await req('/canvas-components/custom.card', 'PATCH', { name: 'New' })).status, 200)
  assert.equal((await req('/canvas/validate', 'POST', { tree: [{ type: 'core.visual_query', slots: { itemTemplate: [{ type: 'ui.content_card' }] } }] })).status, 200)
  const preview = await req('/canvas/preview', 'POST', { tree: [{ type: 'core.visual_query', slots: { itemTemplate: [{ type: 'ui.content_card', props: { title: { source: 'loop_item', path: 'data.title' } } }] } }] })
  assert.equal((await preview.json() as { tree: { children: { props: { title: string } }[] }[] }).tree[0]!.children[1]!.props.title, 'B')
  const region = await req('/regions', 'POST', { slug: 'header', name: 'Header', region: 'header', tree: [], visibilityRules: { includePaths: ['/news'] } }), regionRow = await region.json() as { id: string }
  assert.equal((await req('/regions', 'GET')).status, 200); assert.equal((await req(`/regions/${regionRow.id}`, 'PUT', { name: 'Top' })).status, 200)
  assert.equal((await req('/patterns', 'POST', { uid: 'hero', name: 'Hero', tree: [] })).status, 201); assert.equal((await req('/patterns', 'GET')).status, 200)
  assert.equal((await req('/patterns/hero', 'DELETE')).status, 200); assert.equal((await req(`/regions/${regionRow.id}`, 'DELETE')).status, 200); assert.equal((await req('/canvas-components/custom.card', 'DELETE')).status, 200)
})
test('SSR canvas output escapes content and MCP exposes canvas helpers', async () => {
  const tree = await evaluateCanvasTree([{ type: 'ui.content_card', props: { title: '<script>bad</script>' } }], {})
  assert.match(renderCanvasNodes(tree), /&lt;script&gt;/)
  const deps = { sites: { findBySlug: async () => ({ id: 's' }) }, pages: { findById: async () => null }, canvas: createMemoryCanvasStore() } as never
  assert.equal((await callCanvasMcp(deps, 'cms_list_canvas_components', { siteSlug: 's' }) as { items: unknown[] }).items.length > 0, true)
  assert.deepEqual(await callCanvasMcp(deps, 'cms_validate_canvas_tree', { siteSlug: 's', tree: [{ type: 'ui.heading_text' }] }), { valid: true, errors: [] })
})
test('render resolve and SSR HTML include evaluated page trees and matching regions', async () => {
  const stores = createMemoryStores(), presentation = createMemoryPresentationStores(), canvas = createMemoryCanvasStore(); await stores.sites.create({ slug: 'render-canvas', name: 'Render Canvas', status: 'published' })
  const site = await stores.sites.findBySlug('render-canvas')!, page = await presentation.pages.upsert(site.id, null, { slug: 'home', path: '/canvas', title: 'Canvas page', status: 'published', locale: 'fr', tree: [{ type: 'ui.heading_text', props: { text: 'Resolved heading' } }] })
  await canvas.saveRegion(site.id, null, { slug: 'header', name: 'Header', region: 'header', enabled: true, visibilityRules: { includePaths: ['/canvas'] }, tree: [{ type: 'ui.badge_chip', props: { text: 'Notice' } }] })
  const docs = (() => ({ findOne: async () => null, findMany: async () => ({ items: [], total: 0 }), kind: async () => 'collection' })) as never
  const pages = { ...presentation.pages, listBySite: async () => [{ ...page, tree: [{ type: 'ui.heading_text', props: { text: 'Resolved heading' } }] }] }
  const render = { sites: stores.sites, pages, aliases: presentation.aliases, views: presentation.views, cards: presentation.cards, registry: {}, documents: docs, service: {}, canvas } as never
  const app = createApp({ render, ssr: { ...render, cacheTtlSec: 0 } as never })
  const resolved = await app.request('/api/v1/render/render-canvas/resolve?path=/canvas'), payload = await resolved.json() as { resolvedTree: unknown[]; globalRegions: { header: unknown[][] }; breadcrumbs: unknown[] }
  assert.equal(payload.resolvedTree.length, 1); assert.equal(payload.globalRegions.header.length, 1); assert.equal(payload.breadcrumbs.length, 2)
  assert.deepEqual(payload.breadcrumbs[0], { label: 'Accueil', path: '/' })
  const html = await app.request('/s/render-canvas/canvas'), body = await html.text(); assert.match(body, /Resolved heading/); assert.match(body, /Notice/); assert.equal(html.status, 200); void page
  const mcp = createApp({ ai: { plugins: [] } as never }), listed = await mcp.request('/api/v1/mcp', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/list' }) }), mcpBody = await listed.json() as { result: { tools: { name: string }[] } }
  assert.ok(mcpBody.result.tools.some((tool) => tool.name === 'cms_list_canvas_components'))
})
