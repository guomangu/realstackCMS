import { and, inArray, lt } from 'drizzle-orm'
import { getDb } from '../db/client.js'
import { cmsAuditLogs, cmsDocumentRevisions } from '../db/schema.js'
import type { RetentionRevision, RetentionStore } from './retention.js'
export function createDrizzleRetentionStore(): RetentionStore {
  return {
    listRevisions: async (): Promise<RetentionRevision[]> => {
      const rows = await getDb().select().from(cmsDocumentRevisions)
      return rows.map((row) => ({ id: row.id, documentId: row.docRowId, status: row.status, createdAt: row.createdAt }))
    },
    deleteRevisions: async (ids) => {
      if (!ids.length) return 0
      const rows = await getDb().delete(cmsDocumentRevisions).where(inArray(cmsDocumentRevisions.id, ids)).returning({ id: cmsDocumentRevisions.id })
      return rows.length
    },
    deleteExpiredAuditLogs: async (cutoff) => {
      const rows = await getDb().delete(cmsAuditLogs).where(and(lt(cmsAuditLogs.createdAt, cutoff))).returning({ id: cmsAuditLogs.id })
      return rows.length
    },
  }
}
