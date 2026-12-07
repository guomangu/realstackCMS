import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formStatsCommand } from '../src/commands/forms.mjs'
import { communityFormStatsCommand } from '../src/commands/community.mjs'

describe('form stats command', () => {
  it('gets site form statistics', async () => {
    let path
    const result = await formStatsCommand({ client: { get: async (value) => { path = value; return { submissions: 3 } } }, site: 'demo site', uid: 'contact/form' })
    assert.deepEqual(result, { submissions: 3 })
    assert.equal(path, '/api/v1/admin/sites/demo%20site/forms/contact%2Fform/stats')
  })
  it('gets public form statistics for community display', async () => {
    let path
    await communityFormStatsCommand({ client: { get: async (value) => { path = value; return {} } }, siteSlug: 'demo site', uid: 'contact/form' })
    assert.equal(path, '/api/v1/render/demo%20site/forms/contact%2Fform/stats')
  })
})
