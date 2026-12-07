import assert from 'node:assert/strict'
import { describe, it } from 'node:test'
import { auditDlqCommand } from '../src/commands/dlq.mjs'
import { snapshotDiffCommand } from '../src/commands/snapshot.mjs'

describe('DLQ audit and snapshot diff', () => {
  it('fetches DLQ status and replays all entries', async () => {
    const calls = []
    const client = { get: async (path) => { calls.push(['GET', path]); return [] }, post: async (path, body) => { calls.push(['POST', path, body]); return { replayed: 2 } } }
    await auditDlqCommand({ client, config: { siteSlug: 'demo site' }, status: 'failed' })
    await auditDlqCommand({ client, site: 'demo', replayAll: true })
    assert.deepEqual(calls, [['GET', '/api/v1/admin/sites/demo%20site/dlq?status=failed'], ['POST', '/api/v1/admin/sites/demo/dlq/replay-all', {}]])
  })
  it('prints a human summary or JSON for snapshot diffs', async () => {
    const response = { snapshotId: 'id/1', diff: { summary: { create: 2, update: 1 }, entries: [] } }
    const client = { get: async (path) => { assert.equal(path, '/api/v1/ai/snapshots/id%2F1/diff'); return response } }
    assert.equal(await snapshotDiffCommand({ client, snapshotId: 'id/1' }), 'Snapshot diff id/1\ncreate: 2\nupdate: 1')
    assert.equal(await snapshotDiffCommand({ client, snapshotId: 'id/1', json: true }), JSON.stringify(response, null, 2))
  })
})
