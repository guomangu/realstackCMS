import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { recipeApplyCommand, recipeCheckCommand, recipeListCommand } from '../src/commands/recipes.mjs'
import { diffBlueprints } from '../src/diff.mjs'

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
  it('checks site content and available recipes', async () => {
    const calls = []
    const client = { get: async (path) => {
      calls.push(path)
      return path.endsWith('/recipes') ? ['starter'] : { entityTypes: [{}], taxonomies: [{}], globalRegions: [{}], pages: [{}, {}] }
    } }
    assert.deepEqual(await recipeCheckCommand({ client, config: { siteSlug: 'my site' } }), {
      siteSlug: 'my site', hasEntities: true, hasTaxonomies: true, hasGlobalRegions: true, pageCount: 2, availableRecipes: ['starter'],
    })
    assert.deepEqual(calls, ['/api/v1/ai/export/my%20site', '/api/v1/admin/recipes'])
  })
  it('diffs taxonomy and global region creates, updates, and deletes', () => {
    const diff = diffBlueprints({ taxonomies: [{ uid: 'new' }, { uid: 'changed', value: 2 }], globalRegions: [{ slug: 'new-region' }, { slug: 'changed-region', value: 2 }] }, { taxonomies: [{ uid: 'changed', value: 1 }, { uid: 'removed' }], globalRegions: [{ slug: 'changed-region', value: 1 }, { uid: 'removed-region' }] })
    assert.deepEqual(diff.summary, { create: 2, update: 2, delete: 2, unchanged: 0 })
    assert.ok(diff.entries.some((entry) => entry.section === 'globalRegions' && entry.uid === 'removed-region' && entry.action === 'delete'))
  })
})
