import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { formsExportSchemaCommand, formsImportSchemaCommand } from '../src/commands/forms.mjs'

describe('form schema transfer commands', () => {
  it('exports schema from the export endpoint to a file', async () => {
    const calls = []
    const result = await formsExportSchemaCommand({ client: { get: async (path) => { calls.push(path); return { uid: 'contact' } } }, site: 'demo site', uid: 'contact', out: 'schema.json', write: async (...args) => calls.push(args) })
    assert.deepEqual(result, { schema: { uid: 'contact' }, out: 'schema.json' })
    assert.deepEqual(calls, ['/api/v1/admin/sites/demo%20site/forms/contact/export', ['schema.json', '{\n  "uid": "contact"\n}']])
  })
  it('imports schema JSON to the site import endpoint', async () => {
    let request
    const client = { post: async (...args) => { request = args; return args[1] } }
    assert.deepEqual(await formsImportSchemaCommand({ client, site: 'demo', file: 'schema.json', read: async () => '{"uid":"contact"}' }), { uid: 'contact' })
    assert.deepEqual(request, ['/api/v1/admin/sites/demo/forms/import', { uid: 'contact' }])
  })
})
