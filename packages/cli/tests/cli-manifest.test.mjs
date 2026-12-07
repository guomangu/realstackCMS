import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { manifestCommand } from '../src/commands/manifest.mjs'

describe('manifest command', () => {
  it('fetches the encoded public manifest route', async () => {
    let path
    const result = await manifestCommand({ client: { get: async (value) => { path = value; return { site: {} } } }, siteSlug: 'demo site' })
    assert.deepEqual(result, { site: {} })
    assert.equal(path, '/api/v1/render/demo%20site/manifest.json')
  })
})
