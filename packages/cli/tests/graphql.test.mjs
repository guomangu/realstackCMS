import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { graphqlCommand } from '../src/commands/graphql.mjs'

test('graphql persisted queries list and encode site', async () => {
  let path
  await graphqlCommand({ client: { get: async (value) => { path = value } }, sub: 'list', args: ['my site'] })
  assert.equal(path, '/api/v1/admin/sites/my%20site/persisted-queries')
})
test('graphql register validates arguments', async () => {
  await assert.rejects(() => graphqlCommand({ client: {}, sub: 'register', args: ['site'] }), /name and queryText/)
})
