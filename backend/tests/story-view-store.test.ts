import assert from 'node:assert/strict'
import test from 'node:test'
import { createMemoryStoryViewStore } from '../src/cms/social-interactions/story-view-store.js'

test('story views are idempotent and scoped to site, story, and viewer', async () => {
  const views = createMemoryStoryViewStore()
  await views.markSeen('site-a', 'story-a', 'viewer-a')
  await views.markSeen('site-a', 'story-a', 'viewer-a')
  await views.markSeen('site-a', 'story-b', 'viewer-a')
  await views.markSeen('site-a', 'story-a', 'viewer-b')
  await views.markSeen('site-b', 'story-a', 'viewer-a')
  assert.deepEqual(await views.listSeenStoryIds('site-a', 'viewer-a', ['story-a', 'story-b', 'story-c']), ['story-a', 'story-b'])
  assert.deepEqual(await views.listSeenStoryIds('site-a', 'viewer-b', ['story-a']), ['story-a'])
  assert.deepEqual(await views.listSeenStoryIds('site-b', 'viewer-a', ['story-a']), ['story-a'])
})
