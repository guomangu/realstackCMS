import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { graphqlCommand } from '../src/commands/graphql.mjs'

test('graphql lists persisted queries', async () => {
  let path
  await graphqlCommand({ client: { get: async (value) => { path = value } }, sub: 'list', args: ['my site'] })
  assert.equal(path, '/api/v1/admin/sites/my%20site/persisted-queries')
})
test('graphql registers query and variables schema', async () => {
  let request
  const client = { post: async (...args) => { request = args } }
  await graphqlCommand({ client, sub: 'register', args: ['site', 'lookup', 'query { x }', '{"id":"string"}'] })
  assert.deepEqual(request, ['/api/v1/admin/sites/site/persisted-queries', { name: 'lookup', query: 'query { x }', variablesSchema: { id: 'string' } }])
})
test('graphql registers without schema and removes query', async () => {
  let request
  const client = { post: async (...args) => { request = args }, delete: async (path) => { request = path } }
  await graphqlCommand({ client, sub: 'register', args: ['site', 'lookup', 'query { x }'] })
  assert.deepEqual(request, ['/api/v1/admin/sites/site/persisted-queries', { name: 'lookup', query: 'query { x }' }])
  await graphqlCommand({ client, sub: 'remove', args: ['site', 'id/1'] })
  assert.equal(request, '/api/v1/admin/sites/site/persisted-queries/id%2F1')
})
test('graphql reports invalid arguments and unknown commands', async () => {
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'list' }), /siteSlug/)
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'register', args: ['site'] }), /name and queryText/)
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'register', args: ['site', 'name', 'query', '{'] }), SyntaxError)
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'remove', args: ['site'] }), /queryId/)
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'unknown', args: ['site'] }), /Unknown graphql/)
})
