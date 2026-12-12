import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { Hono } from 'hono'
import { createMemoryEndUserStore } from '../src/cms/auth/end-user-store.memory.js'
import { signEndUserJwt } from '../src/cms/auth/end-user-jwt.js'
import { createMemorySocialInteractionStore } from '../src/cms/social-interactions/social-interaction-store.js'
import type { ActorContext } from '../src/cms/auth/authorizer.js'
import { ApiError, registerErrorHandlers } from '../src/lib/errors.js'
import { createRenderRouter } from '../src/routes/cms-render.js'
import { createPublicSocialInteractionsRouter } from '../src/routes/cms-public-social-interactions.js'

const secret = 'social-interaction-test-secret-0123456789'

async function setup(options: { siteSlug?: string; siteStatus?: string } = {}) {
  const users = createMemoryEndUserStore(), store = createMemorySocialInteractionStore(), siteId = 'site-demo'
  const siteSlug = options.siteSlug ?? 'demo', siteStatus = options.siteStatus ?? 'published'
  const sites = { findBySlug: async (slug: string) => slug === siteSlug ? { id: siteId, slug, name: 'Demo', status: siteStatus } : null }
  const alice = await users.createUser(siteId, { email: 'alice@example.test', username: 'alice', passwordHash: 'hash', confirmed: true })
  const bob = await users.createUser(siteId, { email: 'bob@example.test', username: 'bob', passwordHash: 'hash', confirmed: true })
  const blocked = await users.createUser(siteId, { email: 'blocked@example.test', username: 'blocked', passwordHash: 'hash', confirmed: true, blocked: true })
  const docs = { documents: () => ({ findOne: async (id: string, query?: { status?: string }) => {
    const doc = id === 'post-1' ? { id, entityUid: 'post', status: 'published', data: { likes: 0 } }
      : id === 'draft-post' ? { id, entityUid: 'post', status: 'draft', data: { likes: 9 } } : null
    return doc && (!query?.status || doc.status === query.status) ? doc : null
  } }) }
  let canWrite = true
  const actor: ActorContext = { type: 'user', id: 'moderator', scopes: ['site:write'] }
  const authorizer = { authorize: async (c: { req: { header: (name: string) => string | undefined } }) => {
    if (c.req.header('authorization') !== 'Bearer admin-token') throw new ApiError(401, 'AUTH_REQUIRED', 'Auth required.')
    if (!canWrite) throw new ApiError(403, 'FORBIDDEN', 'Forbidden')
    return actor
  } }
  const render = createRenderRouter({
    sites: sites as never,
    pages: { listBySite: async () => [{ id: 'home', slug: 'home', title: 'Accueil', path: '/', status: 'published', locale: 'fr', pageKind: 'static' }] } as never,
    aliases: { findBySource: async () => null } as never,
    views: { listBySite: async () => [] } as never,
    cards: { listBySite: async () => [] } as never,
    registry: { getSchema: async () => ({ entityTypes: [] }) } as never,
    documents: (() => docs.documents()) as never,
    service: { documents: () => docs.documents() } as never,
  })
  const app = new Hono().route('/', render).route('/', createPublicSocialInteractionsRouter({ sites: sites as never, users, store, secret, documents: docs as never, authorizer }))
  registerErrorHandlers(app)
  const token = (sub: string, tokenSite = siteId) => signEndUserJwt({ sub, siteId: tokenSite, exp: Date.now() + 60_000 }, secret)
  const headers = (jwt: string) => ({ authorization: `Bearer ${jwt}`, 'content-type': 'application/json' })
  return { app, store, users, alice, bob, blocked, token, headers, setCanWrite: (value: boolean) => { canWrite = value } }
}

test('public social state is available on an existing draft site but hides missing sites and unpublished documents', async () => {
  const siteSlug = 'social-community-1', ctx = await setup({ siteSlug, siteStatus: 'draft' })
  const publicPage = await ctx.app.request(`/api/v1/render/${siteSlug}/navigation`)
  assert.equal(publicPage.status, 200)
  assert.equal(((await publicPage.json()) as { items: { path: string }[] }).items[0]?.path, '/')

  const publishedPost = `/api/v1/public/${siteSlug}/social/posts/post/post-1`
  const socialState = await ctx.app.request(publishedPost)
  assert.equal(socialState.status, 200)
  assert.deepEqual(await socialState.json(), { likes: 0, likedByMe: false, commentsCount: 0 })

  assert.equal((await ctx.app.request('/api/v1/public/missing-site/social/posts/post/post-1')).status, 404)
  assert.equal((await ctx.app.request(`/api/v1/public/${siteSlug}/social/posts/post/draft-post`)).status, 404)
})

test('social post actions require a same-site active visitor and are idempotent', async () => {
  const ctx = await setup(), path = '/api/v1/public/demo/social/posts/post/post-1'
  assert.equal((await ctx.app.request(`${path}/like`, { method: 'POST' })).status, 401)
  assert.equal((await ctx.app.request(`${path}/like`, { method: 'POST', headers: ctx.headers(ctx.token(ctx.alice.id, 'other-site')) })).status, 401)
  assert.equal((await ctx.app.request(`${path}/like`, { method: 'POST', headers: ctx.headers(ctx.token(ctx.blocked.id)) })).status, 401)
  const headers = ctx.headers(ctx.token(ctx.alice.id))
  const first = await ctx.app.request(`${path}/like`, { method: 'POST', headers })
  assert.equal(first.status, 200); assert.deepEqual(await first.json(), { liked: true, likes: 1, commentsCount: 0 })
  assert.equal((await ctx.app.request(`${path}/like`, { method: 'POST', headers })).status, 200)
  assert.deepEqual(await (await ctx.app.request(path, { headers })).json(), { likes: 1, likedByMe: true, commentsCount: 0 })
  assert.deepEqual(await (await ctx.app.request(`${path}/like`, { method: 'DELETE', headers })).json(), { liked: false, likes: 0, commentsCount: 0 })
  assert.deepEqual(await (await ctx.app.request(path)).json(), { likes: 0, likedByMe: false, commentsCount: 0 })
})

test('social comments derive identity, stay private while pending, and require moderation scope', async () => {
  const ctx = await setup(), path = '/api/v1/public/demo/social/posts/post/post-1/comments'
  const aliceHeaders = ctx.headers(ctx.token(ctx.alice.id)), bobHeaders = ctx.headers(ctx.token(ctx.bob.id))
  assert.equal((await ctx.app.request(path, { method: 'POST', headers: aliceHeaders, body: JSON.stringify({ body: 'Hello', authorId: ctx.bob.id, authorName: 'Bob' }) })).status, 400)
  const created = await ctx.app.request(path, { method: 'POST', headers: aliceHeaders, body: JSON.stringify({ body: '  Hello from Alice  ' }) })
  assert.equal(created.status, 201)
  const payload = await created.json() as { comment: { id: string; authorName: string; authorHandle: string; status: string; body: string }; pending: boolean }
  assert.equal(payload.pending, true); assert.equal(payload.comment.status, 'pending'); assert.equal(payload.comment.authorName, 'alice')
  assert.equal(payload.comment.authorHandle, 'alice'); assert.equal(payload.comment.body, 'Hello from Alice')
  assert.equal(JSON.stringify(payload).includes('alice@example.test'), false)
  assert.equal(((await (await ctx.app.request(path, { headers: bobHeaders })).json()) as { items: unknown[] }).items.length, 0)
  const own = await ctx.app.request(path, { headers: aliceHeaders })
  assert.equal(((await own.json()) as { items: { id: string }[] }).items[0]?.id, payload.comment.id)
  const adminPath = '/api/v1/admin/sites/demo/social/comments?status=pending'
  assert.equal((await ctx.app.request(adminPath)).status, 401)
  assert.equal((await ctx.app.request(adminPath, { headers: aliceHeaders })).status, 401)
  const adminHeaders = { authorization: 'Bearer admin-token', 'content-type': 'application/json' }
  assert.equal((await ctx.app.request(adminPath, { headers: adminHeaders })).status, 200)
  ctx.setCanWrite(false)
  assert.equal((await ctx.app.request(adminPath, { headers: adminHeaders })).status, 403)
  ctx.setCanWrite(true)
  const approved = await ctx.app.request(`/api/v1/admin/sites/demo/social/comments/${payload.comment.id}`, { method: 'PATCH', headers: adminHeaders, body: JSON.stringify({ status: 'approved' }) })
  assert.equal(approved.status, 200)
  const publicList = await ctx.app.request(path, { headers: bobHeaders })
  assert.equal(((await publicList.json()) as { items: { status: string }[] }).items[0]?.status, 'approved')
  assert.equal((await ctx.app.request(path, { headers: ctx.headers(ctx.token(ctx.alice.id, 'other-site')) })).status, 401)
})

test('profile follow state is scoped, reversible, and rejects self-follow', async () => {
  const ctx = await setup(), profile = '/api/v1/public/demo/social/profiles/bob'
  assert.equal((await ctx.app.request(profile)).status, 200)
  const aliceHeaders = ctx.headers(ctx.token(ctx.alice.id))
  assert.deepEqual(await (await ctx.app.request(`${profile}/follow`, { method: 'POST', headers: aliceHeaders })).json(), { handle: 'bob', following: true, followerCount: 1, followingCount: 0 })
  assert.equal(((await (await ctx.app.request(profile, { headers: aliceHeaders })).json()) as { followedByMe: boolean }).followedByMe, true)
  assert.equal(((await (await ctx.app.request(profile)).json()) as { followerCount: number }).followerCount, 1)
  assert.deepEqual(await (await ctx.app.request(`${profile}/follow`, { method: 'DELETE', headers: aliceHeaders })).json(), { handle: 'bob', following: false, followerCount: 0, followingCount: 0 })
  assert.equal((await ctx.app.request('/api/v1/public/demo/social/profiles/alice/follow', { method: 'POST', headers: aliceHeaders })).status, 400)
})
