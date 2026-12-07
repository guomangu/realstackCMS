import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formsPendingCommand } from '../src/commands/forms.mjs'

describe('forms pending command', () => {
  it('fetches submissions by status for an encoded site', async () => {
    let path
    const result = await formsPendingCommand({ client: { get: async (value) => { path = value; return [] } }, site: 'demo site', status: 'draft' })
    assert.deepEqual(result, [])
    assert.equal(path, '/api/v1/admin/sites/demo%20site/submissions?moderationStatus=draft')
  })
  it('rejects invalid moderation statuses', () => {
    assert.throws(() => formsPendingCommand({ client: { get() {} }, site: 'demo', status: 'all' }), /Invalid moderation status/)
  })
})
