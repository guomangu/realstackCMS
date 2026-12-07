import assert from 'node:assert/strict'
import { test } from 'node:test'
import { applyOptimisticReaction, buildWikiTree } from '../src/community-widgets.js'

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
