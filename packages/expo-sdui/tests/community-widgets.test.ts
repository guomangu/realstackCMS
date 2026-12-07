import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyOptimisticReaction, buildWikiTree, normalizePublicSearchResults, normalizeCommentThread, serializeSubmissionSummary } from '../src/community-widgets.js'
import { normalizeCanvasComponentType } from '../src/canvas-widgets.js'

test('wiki docs form hierarchical taxonomy sections with a general fallback', () => {
  const tree = buildWikiTree([{ uid: 'guide', title: 'Guide' }, { uid: 'setup', title: 'Setup', parentUid: 'guide' }], [
    { uid: 'start', sectionUid: 'setup' }, { uid: 'orphan', taxonomyUid: 'missing' }, { uid: 'overview' },
  ])
  assert.equal(tree[0].children[0].docs[0].uid, 'start')
  assert.equal(tree[1].slug, 'general')
  assert.deepEqual(tree[1].docs.map((doc) => doc.uid), ['orphan', 'overview'])
})

test('wiki TOC section payload maps its items to SDUI docs', () => {
  const tree = buildWikiTree([{ slug: 'guides', name: 'Guides', items: [{ slug: 'intro', title: 'Introduction' }] }], [])
  assert.equal(tree[0].docs[0].slug, 'intro')
})

test('optimistic reactions update clamped aggregate and typed counters immutably', () => {
  const source = { likes: 1, reactions: { like: 1, bookmark: 0 } }
  assert.deepEqual(applyOptimisticReaction(source, 'like', -2), { likes: 0, reactions: { like: 0, bookmark: 0 } })
  assert.deepEqual(applyOptimisticReaction(source, 'bookmark'), { likes: 1, reactions: { like: 1, bookmark: 1 } })
  assert.equal(source.likes, 1)
})
test('public search payload wrappers and Canvas aliases normalize', () => {
  assert.deepEqual(normalizePublicSearchResults({ results: [{ title: 'Guide' }] }), [{ title: 'Guide' }])
  assert.deepEqual(normalizePublicSearchResults({ hits: [{ _source: { title: 'Wiki' }, id: '1' }] }), [{ title: 'Wiki', id: '1' }])
  assert.deepEqual(normalizePublicSearchResults({ data: { results: [{ _source: { title: 'Wiki' }, id: '1' }] } }), [{ title: 'Wiki', id: '1' }])
  assert.equal(normalizeCanvasComponentType('ui.form_embed'), 'FormEmbed')
  assert.equal(normalizeCanvasComponentType('ui.reaction_bar'), 'ReactionBar')
  assert.equal(normalizeCanvasComponentType('ui.wiki_toc'), 'WikiToc')
  assert.equal(normalizeCanvasComponentType('ui.comment_list'), 'CommentList')
  assert.equal(normalizeCanvasComponentType('ui.wiki_history'), 'WikiHistory')
})
test('comments are filtered by post and normalized in chronological order', () => {
  assert.deepEqual(normalizeCommentThread('guide', [
    { id: 'b', postSlug: 'guide', author: { name: 'Bea' }, body: 'Later', likes: 3, createdAt: '2024-02-01' },
    { id: 'x', postSlug: 'other', body: 'Ignore' },
    { id: 'a', post: { slug: 'guide' }, authorName: 'Ada', content: 'First', likes: -1, createdAt: '2024-01-01' },
  ]), [
    { id: 'a', author: 'Ada', body: 'First', likes: 0, createdAt: '2024-01-01' },
    { id: 'b', author: 'Bea', body: 'Later', likes: 3, createdAt: '2024-02-01' },
  ])
})
test('submission summary serializes normalized moderation details', () => {
  assert.deepEqual(serializeSubmissionSummary({ _id: 'sub-1', form: { uid: 'contact' }, status: 'pending', content: { name: 'Ada' }, created_at: '2024-01-01' }), {
    id: 'sub-1', formUid: 'contact', moderationStatus: 'pending', previewText: '{"name":"Ada"}', createdAt: '2024-01-01',
  })
})
