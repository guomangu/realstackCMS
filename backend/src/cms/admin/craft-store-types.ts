export type CraftRow = { id: string; siteId: string; [key: string]: any }

export interface CraftStore {
  listReusable(siteId: string): Promise<CraftRow[]>
  createReusable(input: CraftRow): Promise<CraftRow>
  deleteReusable(siteId: string, id: string): Promise<boolean>
  listDrafts(siteId: string, documentId: string): Promise<CraftRow[]>
  saveDraft(input: CraftRow): Promise<CraftRow>
  findDraft(siteId: string, documentId: string, id: string): Promise<CraftRow | null>
  listViews(siteId: string, entityUid?: string): Promise<CraftRow[]>
  createView(input: CraftRow): Promise<CraftRow>
  deleteView(siteId: string, id: string): Promise<boolean>
  heartbeat(input: CraftRow, ttlMs?: number): Promise<CraftRow>
  listPresence(siteId: string, documentId: string, ttlMs?: number): Promise<CraftRow[]>
  listRevisions(siteId: string, documentId: string): Promise<CraftRow[]>
  restoreRevision(siteId: string, documentId: string, revisionId: string): Promise<CraftRow | null>
}
