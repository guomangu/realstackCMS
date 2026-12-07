import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { authorsShowCommand } from '../src/commands/authors.mjs'

describe('authors show command', () => {
  it('fetches an encoded author profile path', async () => {
    let path
    const result = await authorsShowCommand({ client: { get: async (value) => { path = value; return { handle: 'ada' } } }, siteSlug: 'demo site', handle: 'ada/lovelace' })
    assert.deepEqual(result, { handle: 'ada' })
    assert.equal(path, '/api/v1/render/demo%20site/authors/ada%2Flovelace')
  })
})
