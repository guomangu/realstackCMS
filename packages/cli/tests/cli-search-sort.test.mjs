import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { runSearchCommand, searchCommand } from '../src/commands/search.mjs'

describe('search sort option', () => {
  it('passes sort and entity query parameters', async () => {
    let path
    await runSearchCommand({ client: { get: async (value) => { path = value; return [] } }, siteArg: 'demo', rest: ['guide', '--entity', 'wiki', '--sort', 'likes'], argValue: (args, flag) => args.indexOf(flag) >= 0 ? args[args.indexOf(flag) + 1] : undefined })
    assert.equal(path, '/api/v1/render/demo/search?q=guide&entity=wiki&sort=likes')
  })
  it('rejects unsupported sort values', async () => {
    await assert.rejects(searchCommand({ client: { get() {} }, site: 'demo', sort: 'random' }), /Invalid search sort/)
  })
})
