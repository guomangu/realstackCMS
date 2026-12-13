import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { createMemorySocialInteractionStore } from '../src/cms/social-interactions/social-interaction-store.js'

test('social likes are per-user, site-scoped, idempotent, and removable', async () => {
  const store = createMemorySocialInteractionStore()
  assert.deepEqual(await store.setLike('site-a', 'u1', 'post', 'd1', true), { likes: 1, likedByMe: true, commentsCount: 0 })
  assert.equal((await store.setLike('site-a', 'u1', 'post', 'd1', true)).likes, 1)
  assert.deepEqual(await store.setLike('site-a', 'u2', 'post', 'd1', true), { likes: 2, likedByMe: true, commentsCount: 0 })
  assert.deepEqual(await store.getPostState('site-b', 'post', 'd1', 'u1'), { likes: 0, likedByMe: false, commentsCount: 0 })
  assert.deepEqual(await store.setLike('site-a', 'u1', 'post', 'd1', false), { likes: 1, likedByMe: false, commentsCount: 0 })
  assert.equal((await store.setLike('site-a', 'u1', 'post', 'd1', false)).likes, 1)
})

test('new comments stay pending until moderation and only approved comments count publicly', async () => {
  const store = createMemorySocialInteractionStore()
  const comment = await store.createComment({ siteId: 'site-a', entityUid: 'post', documentId: 'd1', authorId: 'u1', authorName: 'Member', authorHandle: 'member', body: 'Hello' })
  assert.equal(comment.status, 'pending')
  assert.equal((await store.listComments('site-a', 'post', 'd1', { status: 'pending', authorId: 'u1' })).length, 1)
  assert.deepEqual(await store.listComments('site-a', 'post', 'd1', { status: 'pending' }), [])
  assert.deepEqual(await store.listComments('site-a', 'post', 'd1', { status: 'approved' }), [])
  assert.equal((await store.getPostState('site-a', 'post', 'd1')).commentsCount, 0)
  assert.equal(await store.moderateComment('site-b', comment.id, 'approved'), null)
  assert.equal((await store.moderateComment('site-a', comment.id, 'approved'))?.status, 'approved')
  assert.equal((await store.listComments('site-a', 'post', 'd1', { status: 'approved' })).length, 1)
  assert.equal((await store.getPostState('site-a', 'post', 'd1')).commentsCount, 1)
  assert.equal((await store.moderateComment('site-a', comment.id, 'rejected'))?.status, 'rejected')
  assert.equal((await store.listComments('site-a', 'post', 'd1', { status: 'approved' })).length, 0)
  assert.equal((await store.getPostState('site-a', 'post', 'd1')).commentsCount, 0)
})

test('follows are unique, reversible, and isolated by site', async () => {
  const store = createMemorySocialInteractionStore()
  assert.deepEqual(await store.setFollow('site-a', 'u1', 'u2', true), { userId: 'u2', followerCount: 1, followingCount: 0, followedByMe: true })
  assert.equal((await store.setFollow('site-a', 'u1', 'u2', true)).followerCount, 1)
  assert.deepEqual(await store.getProfileCounts('site-a', 'u2'), { userId: 'u2', followerCount: 1, followingCount: 0, followedByMe: false })
  assert.equal((await store.getProfileCounts('site-b', 'u2')).followerCount, 0)
  assert.deepEqual(await store.setFollow('site-a', 'u1', 'u2', false), { userId: 'u2', followerCount: 0, followingCount: 0, followedByMe: false })
})

test('following lists only distinct followed users for the requested site', async () => {
  const store = createMemorySocialInteractionStore()
  await store.setFollow('site-a', 'u1', 'u2', true)
  await store.setFollow('site-a', 'u1', 'u3', true)
  await store.setFollow('site-b', 'u1', 'u4', true)
  await store.setFollow('site-a', 'u1', 'u2', true)
  assert.deepEqual(await store.listFollowing('site-a', 'u1'), ['u2', 'u3'])
  assert.deepEqual(await store.listFollowing('site-b', 'u1'), ['u4'])
  await store.setFollow('site-a', 'u1', 'u2', false)
  assert.deepEqual(await store.listFollowing('site-a', 'u1'), ['u3'])
})
