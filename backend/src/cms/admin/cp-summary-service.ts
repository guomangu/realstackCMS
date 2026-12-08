import type { EntityStore } from './entity-store.types.js'
import type { DocumentStore } from '../documents/document-store.types.js'
import type { PlatformStore } from './content-platform-stores.js'

export interface CpSummaryDeps {
  entities?: Pick<EntityStore, 'listBySite'>
  docStore?: Pick<DocumentStore, 'queryDocuments'>
  pages?: { listBySite(siteId: string): Promise<unknown[]> }
  media?: { listBySite(siteId: string, limit?: number): Promise<unknown[]> }
  platform?: Pick<PlatformStore, 'listMentions'>
  taskRunner?: { listDefinitions(siteId: string): Promise<any[]>; listRuns(definitionId: string): Promise<any[]> }
}
export interface CpSummary {
  recentEntries: { id: string; title: string; label: string; entityLabel: string; entityUid: string; status: string; updatedAt: Date | string }[]
  counts: { entities: number; pages: number; media: number; documents: number }
  queue: { recentRuns: any[]; runningCount: number; failedCount: number }
  unreadMentions: number
  inboxCount: number
}

export async function getCpSummary(deps: CpSummaryDeps, siteId: string, userId?: string): Promise<CpSummary> {
  const entities = await deps.entities?.listBySite(siteId) ?? []
  const pages = await deps.pages?.listBySite(siteId) ?? []
  const media = await deps.media?.listBySite(siteId, 500) ?? []
  const rows: any[] = []
  let documents = 0
  if (deps.docStore) for (const entity of entities) {
    const result = await deps.docStore.queryDocuments({ siteId, entityUid: entity.uid, status: 'all', sort: [{ field: 'updatedAt', dir: 'desc' }], limit: 8, offset: 0, fieldByName: new Map(entity.fields.map((field) => [field.name, field])) })
    documents += result.total
    rows.push(...result.items.map((row) => { const title = String(row.data?.title ?? row.data?.name ?? row.slug ?? row.id); return { id: row.id, title, label: title, entityLabel: entity.displayName, entityUid: row.entityUid, status: row.status, updatedAt: row.updatedAt } }))
  }
  const runs: any[] = []
  if (deps.taskRunner) for (const definition of await deps.taskRunner.listDefinitions(siteId)) runs.push(...await deps.taskRunner.listRuns(definition.id))
  runs.sort((a, b) => new Date(b.createdAt ?? b.startedAt ?? 0).getTime() - new Date(a.createdAt ?? a.startedAt ?? 0).getTime())
  const mentions = userId ? await deps.platform?.listMentions(siteId, userId) ?? [] : []
  return {
    recentEntries: rows.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()).slice(0, 8),
    counts: { entities: entities.length, pages: pages.length, media: media.length, documents },
    queue: { recentRuns: runs.slice(0, 8), runningCount: runs.filter((run) => run.status === 'running').length, failedCount: runs.filter((run) => run.status === 'failed').length },
    unreadMentions: mentions.length,
    inboxCount: mentions.length,
  }
}
