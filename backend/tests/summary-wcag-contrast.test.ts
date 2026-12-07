import { test } from 'node:test'
import assert from 'node:assert/strict'
import { contrastRatio } from '../src/cms/pages/site-theme.js'
import { createCmsSummaryRouter } from '../src/routes/cms-summary.js'

test('WCAG contrast uses sRGB luminance and safely handles invalid colors', () => {
  assert.equal(contrastRatio('#000000', '#ffffff'), 21)
  assert.equal(contrastRatio('#ffffff', '#000000'), 21)
  assert.equal(contrastRatio('invalid', '#ffffff'), 1)
  assert.ok(contrastRatio('#777777', '#ffffff') > 4)
})

test('site summary aggregates published content, tags, contributors, and 404s unknown sites', async () => {
  const fields = ['title', 'body', 'likes', 'author', 'contributors'].map((name) => ({ name, public: true }))
  const records: Record<string, any[]> = { post: [{ status: 'published', data: { title: 'Post', body: '#alpha #beta', likes: 3, author: 'Équipe technique' } }, { status: 'draft', data: { body: '#secret', likes: 99, author: 'Draft Person' } }], 'wiki-page': [{ status: 'published', data: { title: 'Wiki', body: '#alpha', likes: 2, contributors: 'Alice' } }], comment: [{ status: 'published', data: { body: '#comment', likes: 1 } }] }
  const deps: any = { sites: { findBySlug: async (slug: string) => slug === 'demo' ? { id: 's1', slug, name: 'Demo', defaultLocale: 'en', locales: ['en'], themeTokens: {}, siteVariables: {} } : null }, registry: { getSchema: async () => ({ entityTypes: Object.keys(records).map((uid) => ({ uid, fields })) }) }, service: { documents: (_site: string, uid: string) => ({ findMany: async () => ({ items: records[uid] }) }) } }
  const router = createCmsSummaryRouter(deps); router.onError((e, c) => c.json({ error: e.message }, (e as any).status ?? 500))
  const response = await router.request('/api/v1/render/demo/summary'), body = await response.json() as any
  assert.deepEqual(body.stats, { publishedPosts: 1, publishedWikiPages: 1, publishedComments: 1, totalLikes: 6, contributorsCount: 2 })
  assert.deepEqual(body.topTags.map((tag: any) => [tag.tag, tag.count]), [['alpha', 2], ['beta', 1], ['comment', 1]])
  assert.deepEqual(body.topContributors.map((person: any) => person.handle).sort(), ['alice', 'equipe-technique'])
  assert.equal((await router.request('/api/v1/render/missing/summary')).status, 404)
})
