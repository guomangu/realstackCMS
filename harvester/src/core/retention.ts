export interface RetentionRevision { id: string; documentId: string; status: string; createdAt: Date }
export interface RetentionStore {
  listRevisions(): Promise<RetentionRevision[]>
  deleteRevisions(ids: string[]): Promise<number>
  deleteExpiredAuditLogs(cutoff: Date): Promise<number>
}
export async function pruneRetention(store: RetentionStore, now = new Date(), days = 90, auditDays = days) {
  const cutoff = new Date(now.getTime() - days * 86_400_000)
  const revisions = await store.listRevisions()
  const latest = new Map<string, RetentionRevision>()
  for (const row of revisions) {
    if (row.status !== 'published' && row.status !== 'draft') continue
    const key = `${row.documentId}:${row.status}`
    const prior = latest.get(key)
    if (!prior || row.createdAt > prior.createdAt) latest.set(key, row)
  }
  const remove = revisions.filter((row) => row.createdAt < cutoff && latest.get(`${row.documentId}:${row.status}`)?.id !== row.id).map((row) => row.id)
  const revisionsDeleted = await store.deleteRevisions(remove)
  const auditLogsDeleted = await store.deleteExpiredAuditLogs(new Date(now.getTime() - auditDays * 86_400_000))
  return { revisionsDeleted, auditLogsDeleted }
}
