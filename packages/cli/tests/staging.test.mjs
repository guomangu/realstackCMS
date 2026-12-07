import { test } from 'node:test'
import { strict as assert } from 'node:assert'
import { stagingCommand } from '../src/commands/staging.mjs'

test('staging lists environments', async () => {
  let path
  await stagingCommand({ client: { get: async (value) => { path = value } }, sub: 'list', args: ['site'] })
  assert.equal(path, '/api/v1/admin/sites/site/staging/environments')
})
test('staging creates with or without a snapshot', async () => {
  let request
  const client = { post: async (...args) => { request = args } }
  await stagingCommand({ client, sub: 'create', args: ['site', 'staging', 'Release', '{"revision":2}'] })
  assert.deepEqual(request, ['/api/v1/admin/sites/site/staging/snapshot', { environment: 'staging', label: 'Release', content: { revision: 2 } }])
  await stagingCommand({ client, sub: 'create', args: ['site', 'draft', 'Draft'] })
  assert.deepEqual(request, ['/api/v1/admin/sites/site/staging/snapshot', { environment: 'draft', label: 'Draft' }])
})
test('staging promotes a snapshot to a target environment', async () => {
  let request
  await stagingCommand({ client: { post: async (...args) => { request = args } }, sub: 'promote', args: ['site', 'snap/1', 'production'] })
  assert.deepEqual(request, ['/api/v1/admin/sites/site/staging/promote', { snapshotId: 'snap/1', targetEnvironment: 'production' }])
})
test('staging rejects missing data and unknown commands', async () => {
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'list' }), /siteSlug/)
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'create', args: ['site'] }), /environment and label/)
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'create', args: ['site', 'draft', 'x', '{'] }), SyntaxError)
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'promote', args: ['site', 'snap'] }), /snapshotId and targetEnvironment/)
  await assert.rejects(() => stagingCommand({ client: {}, sub: 'unknown', args: ['site'] }), /Unknown staging/)
})
