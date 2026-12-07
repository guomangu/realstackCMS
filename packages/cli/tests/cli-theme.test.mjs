import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { themeGetCommand, themeSetCommand } from '../src/commands/theme.mjs'

describe('theme commands', () => {
  it('gets site theme and patches only supplied fields and variables', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(['GET', path]); return { mode: 'dark' } }, patch: async (path, body) => { calls.push(['PATCH', path, body]); return body } }
    assert.deepEqual(await themeGetCommand({ client, config: { siteSlug: 'demo' } }), { mode: 'dark' })
    const result = await themeSetCommand({ client, site: 'stage site', options: { mode: 'dim', bg: '#123', accent: '#abc', variables: { brand: 'blue' } } })
    assert.deepEqual(result, { mode: 'dim', colors: { background: '#123', accent: '#abc' }, variables: { customVars: { brand: 'blue' } } })
    assert.deepEqual(calls, [['GET', '/api/v1/admin/sites/demo/theme'], ['PATCH', '/api/v1/admin/sites/stage%20site/theme', result]])
  })
})
