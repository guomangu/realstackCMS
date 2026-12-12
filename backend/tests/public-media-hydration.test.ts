import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Hono } from 'hono'
import { hydratePublicMedia } from '../src/cms/documents/public-media-hydration.js'
import { resolvePath } from '../src/cms/pages/page-renderer.js'
import { instagramPostFromDocument } from '../src/cms/social/instagram-post.js'
import { createSocialRouter } from '../src/routes/cms-social-routes.js'
import { createCmsAuthorsRouter } from '../src/routes/cms-authors.js'
import { renderPageHtml } from '../src/cms/pages/ssr-html.js'

const mediaId = 'c77ec5d2-972c-4c64-a769-1abebc72c7f7'
const media = { findById: async () => ({ id: mediaId, siteId: 'site-1', url: `/api/v1/media/${mediaId}`, altText: 'Photo test' }) }

test('public media hydration resolves a site-owned UUID without changing persisted media', async () => {
  const document = { data: { media: mediaId, caption: 'Une photo' } }
  const hydrated = await hydratePublicMedia(document, 'site-1', media)
  assert.equal(hydrated.data.media, mediaId)
  assert.equal(hydrated.data.imageUrl, `/api/v1/media/${mediaId}`)
  assert.equal(hydrated.data.mediaUrl, `/api/v1/media/${mediaId}`)
  assert.equal((await hydratePublicMedia(document, 'site-2', media)).data.imageUrl, undefined)
})

test('public feed resolves studio media references and exposes the widget imageUrl field', async () => {
  const post = instagramPostFromDocument({ id: 'post-1', data: { media: mediaId, caption: 'Une photo' }, slug: 'photo' } as never, new Map([[mediaId, `/api/v1/media/${mediaId}`]]))
  assert.equal(post.mediaUrl, `/api/v1/media/${mediaId}`)
  const app = new Hono().route('/', createSocialRouter({
    sites: { findBySlug: async () => ({ id: 'site-1', slug: 'site' }) } as never,
    store: { listPublicFeed: async () => [{ id: 'post-1', siteId: 'site-1', channelId: '', body: 'Une photo', mediaUrl: post.mediaUrl, status: 'published' }] } as never,
  }))
  const response = await app.request('/api/v1/render/site/social/feed')
  assert.equal((await response.json() as any).items[0].imageUrl, `/api/v1/media/${mediaId}`)
})

test('author profile items include the referenced image URL', async () => {
  const app = new Hono().route('/', createCmsAuthorsRouter({
    sites: { findBySlug: async () => ({ id: 'site-1', slug: 'site' }) } as never,
    registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', mainField: 'title', pathPattern: '/posts/:slug', fields: [{ name: 'title' }, { name: 'author' }, { name: 'media', fieldType: 'media' }] }] }) } as never,
    service: { documents: () => ({ findMany: async () => ({ items: [{ id: 'post-1', slug: 'photo', createdAt: '2026-01-01', data: { title: 'Photo', author: 'alice', media: mediaId } }] }) }) } as never,
    media: media as never,
  }))
  const result = await app.request('/api/v1/render/site/authors/alice').then((response) => response.json() as Promise<any>)
  assert.equal(result.items[0].imageUrl, `/api/v1/media/${mediaId}`)
  assert.equal(result.items[0].imageAlt, 'Photo test')
})

test('entity detail resolution provides an image and SSR renders it', async () => {
  const page = { id: 'page-1', siteId: 'site-1', slug: 'post', path: '/posts/:slug', title: 'Post', pageKind: 'entity_detail', boundEntityUid: 'post', blocks: [], seo: {}, status: 'published', locale: 'fr', version: 1 }
  const site = { id: 'site-1', slug: 'site', name: 'Site', status: 'published', defaultLocale: 'fr', locales: ['fr'], themeTokens: {}, navigation: [], seoDefaults: {} }
  const rendered = await resolvePath({
    sites: { findBySlug: async () => site } as never,
    pages: { listBySite: async () => [page] } as never,
    aliases: { findBySource: async () => null } as never,
    views: { listBySite: async () => [] } as never,
    cards: { listBySite: async () => [] } as never,
    registry: { getSchema: async () => ({ entityTypes: [] }) } as never,
    documents: () => ({ findOne: async () => ({ id: 'post-1', documentId: 'post-1', entityUid: 'post', slug: 'photo', locale: 'fr', status: 'published', data: { media: mediaId, title: 'Photo', caption: 'Une photo' }, relations: {}, computed: {}, version: 1, publishedAt: null, createdAt: '', updatedAt: '' }) } as never),
    media: media as never,
  }, 'site', '/posts/photo', 'fr')
  assert.ok('entity' in rendered && rendered.entity)
  assert.equal(rendered.entity.data.imageUrl, `/api/v1/media/${mediaId}`)
  const html = renderPageHtml({ rendered: rendered as never, locale: 'fr', payload: { entity: rendered.entity } })
  assert.match(html, new RegExp(`<img src="/api/v1/media/${mediaId}" alt="Photo test"`))
})
