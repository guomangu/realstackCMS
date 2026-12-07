import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { stagingCommand } from '../src/commands/staging.mjs'

test('staging validates releases and promotes by id', async () => {
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'create', args: ['site'] }), /environment and label/)
  let path
  await stagingCommand({ client: { post: async (value) => { path = value } }, sub: 'promote', args: ['site', 'release/a', 'production'] })
  assert.equal(path, '/api/v1/admin/sites/site/staging/promote')
})
