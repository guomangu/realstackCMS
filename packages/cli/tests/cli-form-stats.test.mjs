import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formStatsCommand } from '../src/commands/forms.mjs'

describe('form stats command', () => {
  it('gets site form statistics', async () => {
    let path
    const result = await formStatsCommand({ client: { get: async (value) => { path = value; return { submissions: 3 } } }, site: 'demo site', uid: 'contact/form' })
    assert.deepEqual(result, { submissions: 3 })
    assert.equal(path, '/api/v1/admin/sites/demo%20site/forms/contact%2Fform/stats')
  })
})
