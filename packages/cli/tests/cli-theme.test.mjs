import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { themeGetCommand, themeSetCommand, themeExportCommand, themeImportCommand } from '../src/commands/theme.mjs'

describe('theme commands', () => {
  it('exports and imports a theme through dedicated routes', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(['GET', path]); return { mode: 'dark' } }, post: async (path, body) => { calls.push(['POST', path, body]); return body } }
    assert.deepEqual(await themeExportCommand({ client, site: 'demo site' }), { mode: 'dark' })
    assert.deepEqual(await themeImportCommand({ client, site: 'demo site', theme: { mode: 'light' } }), { mode: 'light' })
    assert.deepEqual(calls, [['GET', '/api/v1/admin/sites/demo%20site/theme/export'], ['POST', '/api/v1/admin/sites/demo%20site/theme/import', { mode: 'light' }]])
  })
  it('gets site theme and patches only supplied fields and variables', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(['GET', path]); return { mode: 'dark' } }, patch: async (path, body) => { calls.push(['PATCH', path, body]); return body } }
    assert.deepEqual(await themeGetCommand({ client, config: { siteSlug: 'demo' } }), { mode: 'dark' })
    const result = await themeSetCommand({ client, site: 'stage site', options: { mode: 'dim', bg: '#123', accent: '#abc', variables: { brand: 'blue' } } })
    assert.deepEqual(result, { mode: 'dim', colors: { background: '#123', accent: '#abc' }, variables: { customVars: { brand: 'blue' } } })
    assert.deepEqual(calls, [['GET', '/api/v1/admin/sites/demo/theme'], ['PATCH', '/api/v1/admin/sites/stage%20site/theme', result]])
  })
})
