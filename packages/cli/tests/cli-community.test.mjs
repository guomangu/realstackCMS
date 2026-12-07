import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { contentReactCommand } from '../src/commands/content.mjs'
import { recipeApplyCommand } from '../src/commands/recipes.mjs'
import { searchCommand } from '../src/commands/search.mjs'
import { communityStatsCommand, communityTrendingCommand, communityContributorsCommand, communityTagsCommand, communityNeighborsCommand, communityActivityCommand, communityCommentsCommand, communitySummaryCommand, communityShareCommand, runCommunityCommand } from '../src/commands/community.mjs'

describe('community recipe and content reactions', () => {
  it('fetches rendered community stats and wires the stats subcommand', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return { totalLikes: 3 } } }
    assert.deepEqual(await communityStatsCommand({ client, siteSlug: 'my site' }), { totalLikes: 3 })
    const original = console.log
    console.log = () => {}
    try { await runCommunityCommand({ client, sub: 'stats', args: ['demo'] }) } finally { console.log = original }
    assert.deepEqual(calls, ['/api/v1/render/my%20site/community-stats', '/api/v1/render/demo/community-stats'])
  })
  it('fetches and dispatches a filtered trending feed', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await communityTrendingCommand({ client, siteSlug: 'demo site', entity: 'wiki-page', limit: 8 })
    const original = console.log
    console.log = () => {}
    try { await runCommunityCommand({ client, sub: 'trending', args: ['demo'], argValue: (args, key) => args.indexOf(key) >= 0 ? args[args.indexOf(key) + 1] : undefined }) } finally { console.log = original }
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/trending?entity=wiki-page&limit=8', '/api/v1/render/demo/trending'])
  })
  it('fetches and dispatches contributors with an optional limit', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await communityContributorsCommand({ client, siteSlug: 'demo site', limit: 6 })
    const original = console.log
    console.log = () => {}
    try { await runCommunityCommand({ client, sub: 'contributors', args: ['demo'], argValue: (args, key) => args.indexOf(key) >= 0 ? args[args.indexOf(key) + 1] : undefined }) } finally { console.log = original }
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/contributors?limit=6', '/api/v1/render/demo/contributors'])
  })
  it('fetches and dispatches tags with an optional limit', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await communityTagsCommand({ client, siteSlug: 'demo site', limit: 5 })
    const original = console.log
    console.log = () => {}
    try { await runCommunityCommand({ client, sub: 'tags', args: ['demo'], argValue: (args, key) => args.indexOf(key) >= 0 ? args[args.indexOf(key) + 1] : undefined }) } finally { console.log = original }
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/tags?limit=5', '/api/v1/render/demo/tags'])
  })
  it('fetches and dispatches document neighbors with encoded identifiers', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return {} } }
    await communityNeighborsCommand({ client, siteSlug: 'demo site', entityUid: 'wiki/page', slug: 'intro/one' })
    await runCommunityCommand({ client, sub: 'neighbors', args: ['demo', 'wiki/page', 'intro/one'] })
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/neighbors/wiki%2Fpage/intro%2Fone', '/api/v1/render/demo/neighbors/wiki%2Fpage/intro%2Fone'])
  })
  it('fetches and dispatches filtered activity', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await communityActivityCommand({ client, siteSlug: 'demo site', kind: 'wiki', limit: 4 })
    await runCommunityCommand({ client, sub: 'activity', args: ['demo'], argValue: (args, key) => args.indexOf(key) >= 0 ? args[args.indexOf(key) + 1] : undefined })
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/activity?kind=wiki&limit=4', '/api/v1/render/demo/activity'])
  })
  it('fetches and dispatches filtered comments', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return [] } }
    await communityCommentsCommand({ client, siteSlug: 'demo site', postSlug: 'hello world', entityUid: 'wiki-page' })
    await runCommunityCommand({ client, sub: 'comments', args: ['demo'], argValue: (args, key) => args.indexOf(key) >= 0 ? args[args.indexOf(key) + 1] : undefined })
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/comments?postSlug=hello+world&entity=wiki-page', '/api/v1/render/demo/comments'])
  })
  it('fetches and dispatches the public site summary', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return { site: { slug: 'demo' } } } }
    assert.deepEqual(await communitySummaryCommand({ client, siteSlug: 'demo site' }), { site: { slug: 'demo' } })
    const original = console.log
    console.log = () => {}
    try { await runCommunityCommand({ client, sub: 'summary', args: ['demo'] }) } finally { console.log = original }
    assert.deepEqual(calls, ['/api/v1/render/demo%20site/summary', '/api/v1/render/demo/summary'])
  })
  it('fetches share metadata with path and title filters', async () => { let path; await communityShareCommand({ client: { get: async (value) => { path = value } }, siteSlug: 'demo site', path: '/wiki/one', title: 'A guide' }); assert.equal(path, '/api/v1/render/demo%20site/share-meta?path=%2Fwiki%2Fone&title=A+guide') })
  it('applies the built-in social and wiki recipes', async () => {
    const calls = []
    const client = { post: async (path, body) => { calls.push([path, body]); return { applied: true } } }
    for (const recipeId of ['social-community', 'wiki-knowledge']) await recipeApplyCommand({ client, site: 'docs', recipeId })
    assert.deepEqual(calls, [
      ['/api/v1/admin/sites/docs/recipes/social-community/apply', {}],
      ['/api/v1/admin/sites/docs/recipes/wiki-knowledge/apply', {}],
    ])
  })
  it('posts reactions to the site/entity/document CMS route', async () => {
    let request
    const client = { post: async (path, body) => { request = { path, body }; return body } }
    await contentReactCommand({ client, config: { siteSlug: 'my site' }, entity: 'wiki/article', docId: 'doc/1', type: 'upvote', delta: -1 })
    assert.deepEqual(request, { path: '/api/v1/cms/my%20site/wiki%2Farticle/doc%2F1/react', body: { type: 'upvote', delta: -1 } })
  })
  it('searches public content and formats matches or JSON', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(path); return { items: [{ title: 'Guide', entityUid: 'wiki', excerpt: 'Start here' }] } } }
    assert.equal(await searchCommand({ client, config: { siteSlug: 'demo' }, query: 'getting started', entity: 'wiki', limit: 5 }), 'Guide — wiki — Start here')
    assert.equal(await searchCommand({ client, site: 'docs', query: 'guide', json: true }), '{\n  "items": [\n    {\n      "title": "Guide",\n      "entityUid": "wiki",\n      "excerpt": "Start here"\n    }\n  ]\n}')
    assert.deepEqual(calls, ['/api/v1/render/demo/search?q=getting+started&entity=wiki&limit=5', '/api/v1/render/docs/search?q=guide'])
  })
})
