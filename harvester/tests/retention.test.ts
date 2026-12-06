import { test } from 'node:test'
import assert from 'node:assert/strict'
import { pruneRetention } from '../src/core/retention.js'
test('keeps latest published and draft revisions', async () => {
  const deleted: string[][] = []
  const store = { listRevisions: async () => [
    { id: 'old', documentId: 'd', status: 'published', createdAt: new Date('2020-01-01') },
    { id: 'new', documentId: 'd', status: 'published', createdAt: new Date('2025-01-01') },
    { id: 'draft', documentId: 'd', status: 'draft', createdAt: new Date('2020-01-01') },
  ], deleteRevisions: async (ids: string[]) => { deleted.push(ids); return ids.length }, deleteExpiredAuditLogs: async () => 2 }
  const result = await pruneRetention(store, new Date('2026-01-01'), 90)
  assert.deepEqual(deleted[0], ['old'])
  assert.equal(result.auditLogsDeleted, 2)
})
