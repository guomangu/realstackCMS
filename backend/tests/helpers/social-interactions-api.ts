import { Hono } from 'hono'
import { createMemoryEndUserStore } from '../../src/cms/auth/end-user-store.memory.js'
import { signEndUserJwt } from '../../src/cms/auth/end-user-jwt.js'
import { createMemorySocialInteractionStore } from '../../src/cms/social-interactions/social-interaction-store.js'
import type { ActorContext } from '../../src/cms/auth/authorizer.js'
import { ApiError, registerErrorHandlers } from '../../src/lib/errors.js'
import { createRenderRouter } from '../../src/routes/cms-render.js'
import { createPublicSocialInteractionsRouter } from '../../src/routes/cms-public-social-interactions.js'

const secret = 'social-interaction-test-secret-0123456789'

export async function setup(options: { siteSlug?: string; siteStatus?: string } = {}) {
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
