import assert from 'node:assert/strict'
import { Hono } from 'hono'
import test from 'node:test'
import { renderPageCanvas } from '../src/cms/canvas/page-canvas-render.js'
import { resolvePath } from '../src/cms/pages/page-renderer.js'
import { createCmsAuthorsRouter } from '../src/routes/cms-authors.js'
import { createRenderRouter } from '../src/routes/cms-render.js'

const now = Date.now(), mediaId = 'c77ec5d2-972c-4c64-a769-1abebc72c7f7', url = `/api/v1/media/${mediaId}`
const story = (id: string, expiry: number) => ({ id, documentId: id, entityUid: 'story', siteId: 'site-1', slug: id, locale: 'fr', status: 'published', data: { author: 'alice', media: { id: mediaId, url }, imageUrl: url, 'expires-at': new Date(expiry).toISOString() }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' })
const docs = [story('expired-story', now - 1), story('active-story', now + 60_000)]
const media = { findById: async () => ({ id: mediaId, siteId: 'site-1', url, altText: 'Story photo', variants: { storyScoped: true } }) }

test('authors, page details, views and Canvas exclude expired Stories and never expose scoped URLs', async () => {
  const service = { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: uid === 'story' ? docs : [], total: uid === 'story' ? docs.length : 0 }) }) }
  const schema = { getSchema: async () => ({ entityTypes: [{ uid: 'story', fields: [{ name: 'author' }, { name: 'media' }] }] }) }
  const app = new Hono().route('/', createCmsAuthorsRouter({ sites: { findBySlug: async () => ({ id: 'site-1', slug: 'site', name: 'Site' }) } as never, registry: schema as never, service: service as never, media: media as never }))
  const authors = await app.request('/api/v1/render/site/authors/alice').then((r) => r.json() as Promise<{ items: Record<string, unknown>[] }>)
  assert.deepEqual(authors.items.map((item) => item.id), ['active-story']); assert.equal(authors.items[0]?.imageUrl, undefined)
  const site = { id: 'site-1', slug: 'site', name: 'Site', status: 'published', defaultLocale: 'fr', locales: ['fr'], themeTokens: {}, navigation: [], seoDefaults: {} }
  const page = { id: 'page', siteId: 'site-1', slug: 'story', path: '/stories/:slug', title: 'Story', pageKind: 'entity_detail', boundEntityUid: 'story', blocks: [{ type: 'view', viewUid: 'stories' }], seo: {}, status: 'published', locale: 'fr', version: 1 }
  const deps = { sites: { findBySlug: async () => site }, pages: { listBySite: async () => [page] }, aliases: { findBySource: async () => null }, views: { listBySite: async () => [{ uid: 'stories', entityUid: 'story', queryConfig: {}, cardTemplateUid: '' }] }, cards: { listBySite: async () => [] }, registry: { getSchema: async () => ({ entityTypes: [] }) }, documents: () => ({ findOne: async () => docs[0], findMany: async () => ({ items: docs, total: docs.length }) }), media }
  const rendered = await resolvePath(deps as never, 'site', '/stories/expired-story')
  assert.equal('entity' in rendered && rendered.entity, null)
  const items = (rendered as { viewsData: Record<string, { items: Record<string, unknown>[] }> }).viewsData.stories.items
  assert.deepEqual(items.map((item) => item.id), ['active-story']); assert.equal((items[0]?.data as Record<string, unknown>).media, undefined)
  const canvas = await renderPageCanvas({ store: { listRegions: async () => [] } as never, siteId: 'site-1', tree: [{ type: 'VisualQueryList', props: { entityUid: 'story' } }], path: '/', routeParams: {}, views: {} as never, docs: () => ({ findMany: async () => ({ items: docs, total: docs.length }) }) as never, media })
  assert.deepEqual(canvas.resolvedTree[0]?.loopItems?.map((item) => item.id), ['active-story'])
  assert.equal((canvas.resolvedTree[0]?.loopItems?.[0]?.data as Record<string, unknown>).media, undefined)
  const view = { uid: 'stories', entityUid: 'story', queryConfig: {}, cardTemplateUid: '', exposedFilters: [] }, documentApi = { findOne: async () => docs[0], findMany: async () => ({ items: docs, total: docs.length }) }
  const routeDeps = { sites: { findBySlug: async () => site }, pages: { listBySite: async () => [page] }, aliases: { findBySource: async () => null }, views: { listBySite: async () => [view], findByUid: async () => view }, cards: { listBySite: async () => [] }, registry: { getSchema: async () => ({ entityTypes: [] }) }, documents: () => documentApi, service: { documents: () => documentApi }, media }
  const route = new Hono().route('/', createRenderRouter(routeDeps as never))
  const executed = await route.request('/api/v1/render/site/views/stories/execute', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })
  const routeItems = (await executed.json() as { items: Record<string, unknown>[] }).items
  assert.deepEqual(routeItems.map((item) => item.id), ['active-story']); assert.equal((routeItems[0]?.data as Record<string, unknown>).media, undefined)
})
