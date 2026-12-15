import assert from 'node:assert/strict'
import { test } from 'node:test'
import { recipeCardSlots, recipeDetailTree, recipeFormFields, recipeHomeTree } from '../src/cms/canvas/recipes.js'
import { RECIPE_CATALOG } from '../src/cms/canvas/recipe-catalog.js'
import { resolvePath } from '../src/cms/pages/page-renderer.js'
import { validateCanvasTree } from '../src/cms/canvas/canvas-validator.js'

const recipe = RECIPE_CATALOG.find((item) => item.id === 'social-community')!
const mediaId = 'c77ec5d2-972c-4c64-a769-1abebc72c7f7'
const media = { findById: async () => ({ id: mediaId, siteId: 'site-1', variants: {}, url: `/api/v1/media/${mediaId}`, altText: 'Photo test' }) }

test('social recipe configures optional image media in its cards and post detail', () => {
  assert.equal(recipe.samples.length + recipe.secondary!.samples.length, 0)
  assert.equal(recipe.fields.find((field) => field.name === 'media')?.fieldType, 'media')
  assert.deepEqual(recipeCardSlots(recipe.fields).media, [{ id: 'recipe-media', kind: 'field', path: 'media', widget: 'image' }])
  assert.ok(!recipeFormFields(recipe.fields, recipe.terms).some((field) => field.name === 'media'))
  const home = recipeHomeTree(recipe), detail = recipeDetailTree('post', 'ajouter-commentaire')
  assert.equal(home[1].type, 'ui.community_timeline')
  assert.equal(home[0].props.presentation, 'social-composer')
  assert.equal(home[1].props.presentation, 'social-home')
  assert.equal(home[1].slots.items[0].props.sort, 'publishedAt:desc')
  const card = home[1].slots.itemTemplate[0]
  assert.equal(card.props.presentation, 'social-post')
  assert.equal(card.props.image.path, 'imageUrl')
  assert.equal(detail.find((node) => node.type === 'ui.media_banner')?.props.image.path, 'imageUrl')
  assert.equal(detail.find((node) => node.id === 'detail-body')?.type, 'ui.callout_box')
  assert.equal(detail.some((node) => node.type === 'ui.form_embed'), false)
  assert.equal(detail.find((node) => node.type === 'ui.comment_list')?.props.presentation, 'social-post')
  assert.deepEqual(validateCanvasTree([...home, ...detail]), [])
})

test('public homepage hydrates media refs and changes its ETag when the feed gains a post', async () => {
  const page = { id: 'home', path: '/', title: 'Réseau Social', pageKind: 'static', status: 'published', locale: 'fr', version: 1, tree: recipeHomeTree(recipe), blocks: [], seo: {} }
  const site = { id: 'site-1', slug: 'social', name: 'Social', status: 'published', defaultLocale: 'fr', locales: ['fr'], themeTokens: {}, navigation: [], seoDefaults: {} }
  let posts = [{ id: 'post-1', documentId: 'post-1', entityUid: 'post', slug: 'photo-1', version: 1, updatedAt: '2026-01-01', publishedAt: '2026-01-01', data: { title: 'Photo 1', body: 'Caption', media: mediaId } }]
  const deps = {
    sites: { findBySlug: async () => site }, pages: { listBySite: async () => [page] }, aliases: { findBySource: async () => null },
    views: { listBySite: async () => [] }, cards: { listBySite: async () => [] }, registry: undefined,
    documents: () => ({ findMany: async () => ({ items: posts }) }), canvas: { listRegions: async () => [] }, media,
  } as never
  const first = await resolvePath(deps, 'social', '/', 'fr')
  assert.ok('resolvedTree' in first)
  const timeline = first.resolvedTree?.find((node) => node.type === 'ui.community_timeline')!
  const firstCard = timeline.slots.items[0].slots.items[0]
  assert.equal(timeline.slots.itemTemplate[0].props.image.path, 'imageUrl')
  assert.equal(firstCard.props.image, `/api/v1/media/${mediaId}`)
  posts = [...posts, { ...posts[0], id: 'post-2', documentId: 'post-2', slug: 'photo-2', version: 1 }]
  const second = await resolvePath(deps, 'social', '/', 'fr')
  assert.notEqual(first.etag, second.etag)
  assert.deepEqual(
    second.resolvedTree?.find((node) => node.type === 'ui.community_timeline')?.slots.items[0].loopItems?.map((item) => item.slug),
    ['photo-1', 'photo-2'],
  )
})

test('social feed puts the newest published photo before a later-created older text post', async () => {
  const rows = [
    { id: 'old', documentId: 'old', entityUid: 'post', slug: 'old-text', createdAt: '2026-03-20', publishedAt: '2026-03-25', data: { title: 'Old text' } },
    { id: 'photo', documentId: 'photo', entityUid: 'post', slug: 'new-photo', createdAt: '2026-03-10', publishedAt: '2026-03-30', data: { title: 'New photo', media: mediaId } },
  ]
  let appliedSort = ''
  const deps = {
    sites: { findBySlug: async () => ({ id: 'site-1', slug: 'social', status: 'published' }) },
    pages: { listBySite: async () => [{ id: 'home', path: '/', title: 'Social', status: 'published', locale: 'fr', tree: recipeHomeTree(recipe), blocks: [] }] },
    aliases: { findBySource: async () => null }, views: { listBySite: async () => [] }, cards: { listBySite: async () => [] }, registry: undefined,
    documents: () => ({ findMany: async (query: { sort?: string }) => {
      appliedSort = query.sort ?? ''
      const field = appliedSort.startsWith('publishedAt') ? 'publishedAt' : 'createdAt'
      return { items: [...rows].sort((a, b) => Date.parse(b[field]) - Date.parse(a[field])) }
    } }), canvas: { listRegions: async () => [] }, media,
  } as never
  const rendered = await resolvePath(deps, 'social', '/', 'fr')
  assert.ok('resolvedTree' in rendered)
  const timeline = rendered.resolvedTree?.find((node) => node.type === 'ui.community_timeline')!
  assert.equal(appliedSort, 'publishedAt:desc')
  assert.deepEqual(timeline.slots.items[0].loopItems?.map((row) => row.slug), ['new-photo', 'old-text'])
})
