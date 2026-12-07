import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { contentReactCommand } from '../src/commands/content.mjs'
import { recipeApplyCommand } from '../src/commands/recipes.mjs'

describe('community recipe and content reactions', () => {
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
})
