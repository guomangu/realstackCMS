import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { recipeApplyCommand, recipeListCommand } from '../src/commands/recipes.mjs'

describe('recipe commands', () => {
  it('lists recipes from the admin endpoint', async () => {
    const client = { get: async (path) => { assert.equal(path, '/api/v1/admin/recipes'); return ['starter'] } }
    assert.deepEqual(await recipeListCommand({ client }), ['starter'])
  })
  it('applies a recipe using explicit or configured site and encoded identifiers', async () => {
    let posted
    const client = { post: async (path, body) => { posted = { path, body }; return { applied: true } } }
    await recipeApplyCommand({ client, config: { siteSlug: 'configured site' }, recipeId: 'recipe/one' })
    assert.equal(posted.path, '/api/v1/admin/sites/configured%20site/recipes/recipe%2Fone/apply')
    assert.deepEqual(posted.body, {})
    await recipeApplyCommand({ client, config: {}, site: 'explicit', recipeId: 'x' })
    assert.equal(posted.path, '/api/v1/admin/sites/explicit/recipes/x/apply')
  })
})
