import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { auditRoutesCommand } from '../src/commands/audit-routes.mjs'

describe('audit routes', () => {
  it('checks common and optional site routes with status results', async () => {
    const calls = []
    const result = await auditRoutesCommand({ siteSlug: 'demo site', client: { get: async (path) => { calls.push(path); if (path.endsWith('/submissions')) throw Object.assign(new Error('no'), { status: 403 }) } } })
    assert.deepEqual(calls, ['/health', '/api/v1/plugins', '/api/v1/admin/sites/demo%20site/forms', '/api/v1/admin/sites/demo%20site/submissions'])
    assert.deepEqual(result, { ok: false, checks: calls.map((path, index) => ({ path, status: index === 3 ? 403 : 200 })) })
  })
})
