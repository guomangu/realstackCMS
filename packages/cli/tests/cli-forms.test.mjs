import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { formsApplyCommand, formsExportCommand, formsListCommand } from '../src/commands/forms.mjs'

describe('forms commands', () => {
  it('lists schemas and exports a form to JSON', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'forms-'))
    const calls = []
    const client = { get: async (path) => { calls.push(path); return path.endsWith('/forms') ? [] : { uid: 'contact', fields: [] } } }
    await formsListCommand({ client, config: { siteSlug: 'demo' } })
    const out = join(dir, 'contact.json')
    const result = await formsExportCommand({ client, config: { siteSlug: 'demo' }, uid: 'contact', out })
    assert.deepEqual(calls, ['/api/v1/admin/sites/demo/forms', '/api/v1/admin/sites/demo/forms/contact'])
    assert.deepEqual(JSON.parse(await readFile(out, 'utf8')), result.schema)
    await rm(dir, { recursive: true, force: true })
  })
  it('applies JSON schema to the selected site', async () => {
    let request
    const client = { post: async (path, body) => { request = { path, body }; return body } }
    const result = await formsApplyCommand({ client, site: 'stage site', file: 'form.json', read: async () => '{"uid":"signup"}' })
    assert.deepEqual(request, { path: '/api/v1/admin/sites/stage%20site/forms', body: { uid: 'signup' } })
    assert.deepEqual(result, request.body)
  })
})
