import { randomUUID } from 'node:crypto'
import type { CraftStore, CraftRow } from './craft-store-types.js'
import { CraftStorePgAdapter } from './craft-store-pg.js'

export class InMemoryCraftStore implements CraftStore {
  private reusable: CraftRow[] = []
  private drafts: CraftRow[] = []
  private views: CraftRow[] = []
  private presence: CraftRow[] = []
  private revisions: CraftRow[] = []

  async listReusable(siteId: string) { return this.reusable.filter((row) => row.siteId === siteId) }
  async createReusable(input: CraftRow) {
    const row = { ...input, id: input.id || randomUUID() }
    this.reusable.push(row)
    return row
  }
  async deleteReusable(siteId: string, id: string) {
    const count = this.reusable.length
    this.reusable = this.reusable.filter((row) => row.siteId !== siteId || row.id !== id)
    return this.reusable.length !== count
  }
  async listDrafts(siteId: string, documentId: string) {
    return this.drafts.filter((row) => row.siteId === siteId && row.documentId === documentId)
  }
  async saveDraft(input: CraftRow) {
    const current = input.isAutosave && this.drafts.find((row) =>
      row.siteId === input.siteId && row.documentId === input.documentId && row.isAutosave)
    if (current) { Object.assign(current, input, { updatedAt: new Date() }); this.addRevision(input); return current }
    const row = { ...input, id: randomUUID(), updatedAt: new Date() }
    this.drafts.push(row)
    this.addRevision(input)
    return row
  }
  async findDraft(siteId: string, documentId: string, id: string) {
    return this.drafts.find((row) => row.siteId === siteId && row.documentId === documentId && row.id === id) || null
  }
  async listViews(siteId: string, entityUid?: string) {
    return this.views.filter((row) => row.siteId === siteId && (!entityUid || row.entityUid === entityUid))
  }
  async createView(input: CraftRow) {
    const row = { ...input, id: randomUUID() }
    this.views.push(row)
    return row
  }
  async deleteView(siteId: string, id: string) {
    const count = this.views.length
    this.views = this.views.filter((row) => row.siteId !== siteId || row.id !== id)
    return this.views.length !== count
  }
  async heartbeat(input: CraftRow, ttlMs = 30000) {
    this.expirePresence(ttlMs)
    const current = this.presence.find((row) => row.siteId === input.siteId &&
      row.documentId === input.documentId && row.userId === input.userId)
    if (current) { Object.assign(current, input, { updatedAt: new Date() }); return current }
    const row = { ...input, id: randomUUID(), updatedAt: new Date() }
    this.presence.push(row)
    return row
  }
  async listPresence(siteId: string, documentId: string, ttlMs = 30000) {
    this.expirePresence(ttlMs)
    return this.presence.filter((row) => row.siteId === siteId && row.documentId === documentId)
  }
  async listRevisions(siteId: string, documentId: string) {
    return this.revisions.filter((row) => row.siteId === siteId && row.documentId === documentId)
  }
  async restoreRevision(siteId: string, documentId: string, revisionId: string) {
    return this.revisions.find((row) => row.siteId === siteId && row.documentId === documentId && row.id === revisionId) ?? null
  }
  private expirePresence(ttlMs: number) {
    this.presence = this.presence.filter((row) => Date.now() - row.updatedAt.getTime() < ttlMs)
  }
  private addRevision(input: CraftRow) { this.revisions.push({ ...input, id: randomUUID(), createdAt: new Date() }) }
}

export class PgCraftStore implements CraftStore {
  private adapter: CraftStorePgAdapter
  private presenceStore = new InMemoryCraftStore()
  constructor(readonly db: any) { this.adapter = new CraftStorePgAdapter(db) }
  listReusable(siteId: string) { return this.adapter.listReusable(siteId) }
  createReusable(input: CraftRow) { return this.adapter.createReusable(input) }
  deleteReusable(siteId: string, id: string) { return this.adapter.deleteReusable(siteId, id) }
  listDrafts(siteId: string, documentId: string) { return this.adapter.listDrafts(siteId, documentId) }
  saveDraft(input: CraftRow) { return this.adapter.saveDraft(input) }
  findDraft(siteId: string, documentId: string, id: string) { return this.adapter.findDraft(siteId, documentId, id) }
  listViews(siteId: string, entityUid?: string) { return this.adapter.listViews(siteId, entityUid) }
  createView(input: CraftRow) { return this.adapter.createView(input) }
  deleteView(siteId: string, id: string) { return this.adapter.deleteView(siteId, id) }
  heartbeat(input: CraftRow, ttlMs?: number) { return this.presenceStore.heartbeat(input, ttlMs) }
  listPresence(siteId: string, documentId: string, ttlMs?: number) { return this.presenceStore.listPresence(siteId, documentId, ttlMs) }
  listRevisions(siteId: string, documentId: string) { return this.adapter.listRevisions(siteId, documentId) }
  restoreRevision(siteId: string, documentId: string, revisionId: string) {
    return this.adapter.restoreRevision(siteId, documentId, revisionId)
  }
}
