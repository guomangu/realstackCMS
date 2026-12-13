import { Hono } from 'hono'
import { createMemoryEndUserStore } from '../../src/cms/auth/end-user-store.memory.js'
import { signEndUserJwt } from '../../src/cms/auth/end-user-jwt.js'
import { createMemorySocialInteractionStore } from '../../src/cms/social-interactions/social-interaction-store.js'
import type { ActorContext } from '../../src/cms/auth/authorizer.js'
import { ApiError, registerErrorHandlers } from '../../src/lib/errors.js'
import { createRenderRouter } from '../../src/routes/cms-render.js'
import { createPublicSocialInteractionsRouter } from '../../src/routes/cms-public-social-interactions.js'

const secret = 'social-interaction-test-secret-0123456789'

export async function setup(options: { siteSlug?: string; siteStatus?: string; followingSqlState?: string } = {}) {
  const users = createMemoryEndUserStore(), store = createMemorySocialInteractionStore(), siteId = 'site-demo'
  const siteSlug = options.siteSlug ?? 'demo', siteStatus = options.siteStatus ?? 'published'
  const sites = { findBySlug: async (slug: string) => slug === siteSlug ? { id: siteId, slug, name: 'Demo', status: siteStatus } : slug === 'foreign' ? { id: 'site-other', slug, name: 'Other', status: 'published' } : null }
  const alice = await users.createUser(siteId, { email: 'alice@example.test', username: 'alice', passwordHash: 'hash', confirmed: true })
  const bob = await users.createUser(siteId, { email: 'bob@example.test', username: 'bob', passwordHash: 'hash', confirmed: true })
  const blocked = await users.createUser(siteId, { email: 'blocked@example.test', username: 'blocked', passwordHash: 'hash', confirmed: true, blocked: true })
  const foreign = await users.createUser('site-other', { email: 'foreign@example.test', username: 'foreign', passwordHash: 'hash', confirmed: true })
  const posts = [
    { id: 'bob-new', entityUid: 'post', status: 'published', createdAt: '2026-03-01T00:00:00.000Z', publishedAt: '2026-03-04T00:00:00.000Z', data: { author: 'bob', secret: 'private', media: 'photo' } },
    { id: 'alice-post', entityUid: 'post', status: 'published', createdAt: '2026-03-05T00:00:00.000Z', publishedAt: '2026-03-05T00:00:00.000Z', data: { author: 'alice' } },
    { id: 'bob-legacy', entityUid: 'post', status: 'published', createdAt: '2026-03-02T12:00:00.000Z', publishedAt: null, data: { author: 'bob' } },
    { id: 'bob-old', entityUid: 'post', status: 'published', createdAt: '2026-03-03T00:00:00.000Z', publishedAt: '2026-03-02T00:00:00.000Z', data: { author: 'bob' } },
    { id: 'bob-draft', entityUid: 'post', status: 'draft', createdAt: '2026-03-06T00:00:00.000Z', publishedAt: null, data: { author: 'bob' } },
  ]
  let documentSort: string | string[] | undefined
  const docs = { documents: (requestedSiteId: string) => ({ findOne: async (id: string, query?: { status?: string }) => {
    const doc = id === 'post-1' ? { id, entityUid: 'post', status: 'published', data: { likes: 0 } }
      : id === 'draft-post' ? { id, entityUid: 'post', status: 'draft', data: { likes: 9 } } : null
    return doc && (!query?.status || doc.status === query.status) ? doc : null
  }, findMany: async (query: { status?: string; filters?: { author?: { $in?: string[] } }; sort?: string | string[]; limit?: number }) => {
    documentSort = query.sort
    if (options.followingSqlState) throw Object.assign(new Error('redacted fixture failure'), { cause: { code: options.followingSqlState } })
    if (requestedSiteId !== siteId) return { items: [], total: 0, limit: query.limit ?? 20, offset: 0 }
    const authors = query.filters?.author?.$in ?? []
    const items = posts.filter((post) => post.status === query.status && authors.includes(String(post.data.author)))
      .sort((a, b) => Date.parse(b.publishedAt ?? b.createdAt) - Date.parse(a.publishedAt ?? a.createdAt)).slice(0, query.limit)
    return { items: items.map((item) => ({ ...item, documentId: item.id, locale: 'fr', relations: {}, computed: {}, version: 1 })), total: items.length, limit: query.limit ?? 20, offset: 0 }
  } }) }
  const registry = { entity: async (_id: string, uid: string) => {
    if (uid !== 'post') throw new ApiError(404, 'ENTITY_TYPE_NOT_FOUND', 'Missing entity.')
    return { uid, fields: [{ name: 'author' }, { name: 'secret', private: true }] }
  } }
  const media = { findById: async (id: string) => id === 'photo' ? { id, siteId, url: `/api/v1/media/${id}`, altText: 'Photo publique' } : null }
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
    documents: ((requestedSiteId: string) => docs.documents(requestedSiteId)) as never,
    service: { documents: (requestedSiteId: string) => docs.documents(requestedSiteId) } as never,
  })
  const app = new Hono().route('/', render).route('/', createPublicSocialInteractionsRouter({ sites: sites as never, users, store, secret, documents: docs as never, registry: registry as never, media: media as never, authorizer }))
  registerErrorHandlers(app)
  const token = (sub: string, tokenSite = siteId) => signEndUserJwt({ sub, siteId: tokenSite, exp: Date.now() + 60_000 }, secret)
  const expiredToken = (sub: string) => signEndUserJwt({ sub, siteId, exp: Date.now() - 1 }, secret)
  const headers = (jwt: string) => ({ authorization: `Bearer ${jwt}`, 'content-type': 'application/json' })
  return { app, store, users, alice, bob, blocked, foreign, token, expiredToken, headers, documentSort: () => documentSort, setCanWrite: (value: boolean) => { canWrite = value } }
}
