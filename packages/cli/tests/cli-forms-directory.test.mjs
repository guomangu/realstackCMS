import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { communityFormsCommand, runCommunityCommand } from '../src/commands/community.mjs'

describe('community forms directory', () => {
  it('fetches the encoded public forms directory', async () => {
    let path
    assert.deepEqual(await communityFormsCommand({ client: { get: async (value) => { path = value; return [] } }, siteSlug: 'demo site' }), [])
    assert.equal(path, '/api/v1/render/demo%20site/forms')
  })
  it('dispatches the forms subcommand', async () => {
    let output
    const log = console.log
    console.log = (value) => { output = value }
    try { await runCommunityCommand({ client: { get: async () => [{ uid: 'contact' }] }, sub: 'forms', args: ['demo'] }) } finally { console.log = log }
    assert.equal(output, '[\n  {\n    "uid": "contact"\n  }\n]')
  })
})
