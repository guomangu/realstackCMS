import { randomUUID } from 'node:crypto'
import { Hono } from 'hono'
import { createMemoryEndUserStore } from '../../src/cms/auth/end-user-store.memory.js'
import { signEndUserJwt } from '../../src/cms/auth/end-user-jwt.js'
import { createMemorySocialInteractionStore } from '../../src/cms/social-interactions/social-interaction-store.js'
import { createMemoryStoryViewStore } from '../../src/cms/social-interactions/story-view-store.js'
import { createPublicSocialInteractionsRouter } from '../../src/routes/cms-public-social-interactions.js'
import { ApiError, registerErrorHandlers } from '../../src/lib/errors.js'

const secret = 'social-story-test-secret-0123456789'
export async function setupStories() {
  const users = createMemoryEndUserStore(), social = createMemorySocialInteractionStore(), siteId = 'site-demo'
  const sites = { findBySlug: async (slug: string) => slug === 'demo' ? { id: siteId, slug, name: 'Demo' } : slug === 'foreign' ? { id: 'site-other', slug, name: 'Foreign' } : null }
  const createUser = (username: string, owner = siteId) => users.createUser(owner, { email: `${username}@example.test`, username, passwordHash: 'hash', confirmed: true })
  const [alice, bob, carol, foreign] = await Promise.all([createUser('alice'), createUser('bob'), createUser('carol'), createUser('dana', 'site-other')])
  const docs = storyDocuments(), views = createMemoryStoryViewStore()
  const media = { findById: async (id: string) => id === '00000000-0000-4000-8000-000000000001' ? { id, siteId, url: `/api/v1/media/${id}`, mimeType: 'image/png', altText: 'P55 story photo' } : id === '00000000-0000-4000-8000-000000000002' ? { id, siteId: 'site-other', url: `/api/v1/media/${id}`, mimeType: 'image/png', altText: 'Foreign story photo' } : id === '00000000-0000-4000-8000-000000000003' ? { id, siteId, url: `/api/v1/media/${id}`, mimeType: 'video/mp4', altText: 'Video fixture' } : null }
  const app = new Hono().route('/', createPublicSocialInteractionsRouter({ sites: sites as never, users, store: social, secret, documents: docs as never, registry: {} as never, media: media as never, storyViews: views }))
  registerErrorHandlers(app)
  const token = (sub: string, owner = siteId, exp = Date.now() + 60_000) => signEndUserJwt({ sub, siteId: owner, exp }, secret)
  const headers = (jwt: string) => ({ authorization: `Bearer ${jwt}`, 'content-type': 'application/json' })
  return { app, docs, users, alice, bob, carol, foreign, token, headers, photo: '00000000-0000-4000-8000-000000000001', foreignPhoto: '00000000-0000-4000-8000-000000000002', video: '00000000-0000-4000-8000-000000000003', expired: (id: string) => token(id, siteId, Date.now() - 1), follow: (from: string, to: string) => social.setFollow(siteId, from, to, true) }
}
function storyDocuments() {
  const rows = new Map<string, any>()
  let lastQuery: any
  const envelope = (id: string, siteId: string, data: Record<string, unknown>, status = 'published', slug = id) => ({ id, documentId: id, entityUid: 'story', siteId, slug, locale: 'fr', status, data, relations: {}, computed: {}, version: 1, publishedAt: new Date().toISOString(), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
  const documents = (siteId: string, entityUid: string) => {
    const list = () => [...rows.values()].filter((row) => row.siteId === siteId && row.entityUid === entityUid)
    return {
      findOne: async (id: string, query?: { status?: string }) => list().find((row) => row.id === id && (!query?.status || row.status === query.status)) ?? null,
      findMany: async (query: any = {}) => {
        lastQuery = query
        const owners = query.filters?.['owner-id']?.$in ?? [], expiry = query.filters?.['expires-at']?.$gt
        const items = list().filter((row) => row.status === query.status && owners.includes(row.data['owner-id']) && Date.parse(String(row.data['expires-at'])) > Date.parse(expiry))
        return { items, total: items.length, limit: query.limit ?? 100, offset: 0 }
      },
      create: async (input: { data: Record<string, unknown>; status?: string; slug?: string }) => { const row = envelope(randomUUID(), siteId, input.data, input.status ?? 'draft', input.slug); rows.set(row.id, row); return row },
      publish: async (id: string) => { const row = rows.get(id); if (row) row.status = 'published'; return row },
      delete: async (id: string) => rows.delete(id),
    }
  }
  return { documents, lastQuery: () => lastQuery, seed: (siteId: string, data: Record<string, unknown>, status = 'published') => { const row = envelope(randomUUID(), siteId, data, status); rows.set(row.id, row); return row } }
}
