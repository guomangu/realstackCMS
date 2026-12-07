import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { themeModeCommand } from '../src/commands/theme.mjs'

describe('theme mode command', () => {
  it('patches the requested mode for the encoded site slug', async () => {
    const calls = []
    const client = { patch: async (...args) => { calls.push(args); return args[1] } }
    assert.deepEqual(await themeModeCommand({ client, site: 'demo site', mode: 'dim' }), { mode: 'dim' })
    assert.deepEqual(calls, [['/api/v1/admin/sites/demo%20site/theme', { mode: 'dim' }]])
  })
  it('rejects invalid modes without making a request', () => {
    assert.throws(() => themeModeCommand({ client: { patch() {} }, site: 'demo', mode: 'sepia' }), /Invalid theme mode/)
  })
})
