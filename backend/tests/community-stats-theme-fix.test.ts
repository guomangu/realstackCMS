import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Hono } from 'hono'
import { createCmsCommunityStatsRouter } from '../src/routes/cms-community-stats.js'
import { createAdminSiteThemeRouter } from '../src/routes/cms-admin-site-theme.js'
import { normalizeSiteTheme } from '../src/cms/pages/site-theme.js'

test('community stats counts only published documents and distinct contributors', async () => {
  const docs = [
    { status: 'published', data: { likes: 3, author: 'Alice', contributors: ['Bob'] } },
    { status: 'published', data: { likes: -4, username: ' alice ', handle: 'Carol' } },
    { status: 'draft', data: { likes: 99, author: 'Secret' } },
  ]
  const fields = ['likes', 'author', 'username', 'handle', 'contributors'].map((name) => ({ name, public: true }))
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug } : null }, registry: { getSchema: async () => ({ entityTypes: [{ uid: 'post', fields }, { uid: 'wiki-page', fields }, { uid: 'comment', fields }] }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => uid === 'post' ? docs : [{ status: 'published', data: { likes: 2, contributors: 'Bob, Dave' } }] }) } }
  const router = createCmsCommunityStatsRouter(deps)
  router.onError((error, c) => c.json({ error: error.message }, (error as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/community-stats'), body = await response.json() as any
  assert.deepEqual([body.publishedPosts, body.publishedWikiPages, body.publishedComments, body.totalLikes, body.contributorsCount], [2, 1, 1, 7, 4])
  assert.equal((await router.request('/api/v1/render/missing/community-stats')).status, 404)
})

test('PATCH theme accepts empty optional media URLs', async () => {
  const site: Record<string, any> = { id: 's1', slug: 'demo', themeTokens: {}, siteVariables: {} }
  const app = new Hono().route('/', createAdminSiteThemeRouter({
    sites: {
      findBySlug: async (slug: string) => slug === 'demo' ? site as any : null,
      update: async (_id: string, patch: Record<string, unknown>) => Object.assign(site, patch),
    } as any,
  }))
  const response = await app.request('/api/v1/admin/sites/demo/theme', {
    method: 'PATCH', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ variables: { backgroundImageUrl: '', backgroundVideoUrl: '', logoUrl: '' } }),
  })
  assert.equal(response.status, 200)
  const normalized = await response.json() as any
  assert.equal(normalized.variables.backgroundImageUrl, undefined)
  assert.equal(normalized.variables.backgroundVideoUrl, undefined)
  assert.equal(normalized.variables.logoUrl, undefined)
})
