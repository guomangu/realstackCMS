import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { auditSiteCommand, runAuditCommand } from '../src/commands/audit.mjs'

describe('audit site command', () => {
  it('fetches health for an encoded site slug', async () => {
    let path
    assert.deepEqual(await auditSiteCommand({ client: { get: async (value) => { path = value; return { ok: true } } }, site: 'demo site' }), { ok: true })
    assert.equal(path, '/api/v1/admin/sites/demo%20site/health')
  })
  it('dispatches the selected site', async () => {
    let output
    const log = console.log
    console.log = (value) => { output = value }
    try { await runAuditCommand({ client: { get: async () => ({ healthy: true }) }, config: {}, sub: 'site', args: ['demo'], argValue: () => undefined }) } finally { console.log = log }
    assert.equal(output, '{\n  "healthy": true\n}')
  })
})
