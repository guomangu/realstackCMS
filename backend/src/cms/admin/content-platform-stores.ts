import { createHash, randomUUID } from 'node:crypto'
import { sql } from 'drizzle-orm'
export type PlatformRow = { id: string; siteId: string; [key: string]: any }
export interface PlatformStore {
  listPersisted(siteId: string): Promise<PlatformRow[]>
  getPersisted(siteId: string, hash: string): Promise<PlatformRow | null>
  savePersisted(siteId: string, query: string, name?: string, variablesSchema?: Record<string, unknown>): Promise<PlatformRow>
  deletePersisted(siteId: string, id: string): Promise<boolean>
  saveSnapshot(row: PlatformRow): Promise<PlatformRow>
  listSnapshots(siteId: string): Promise<PlatformRow[]>
  getSnapshot(siteId: string, id: string): Promise<PlatformRow | null>
  listComments(siteId: string, documentId: string): Promise<PlatformRow[]>
  addComment(row: PlatformRow): Promise<PlatformRow>
  resolveComment(siteId: string, id: string): Promise<PlatformRow | null>
  listMentions(siteId: string, user: string): Promise<PlatformRow[]>
}

export class InMemoryContentPlatformStore implements PlatformStore {
  protected persisted: PlatformRow[] = []
  protected snapshots: PlatformRow[] = []
  protected comments: PlatformRow[] = []
  async listPersisted(siteId: string) { return this.persisted.filter((row) => row.siteId === siteId) }
  async getPersisted(siteId: string, hash: string) { return this.persisted.find((row) => row.siteId === siteId && row.hash === hash) ?? null }
  async savePersisted(siteId: string, query: string, name = '', variablesSchema?: Record<string, unknown>) {
    const hash = createHash('sha256').update(query).digest('hex')
    const old = await this.getPersisted(siteId, hash)
    if (old) { old.query = query; old.name = name; old.variablesSchema = variablesSchema; return old }
    const row = { id: randomUUID(), siteId, hash, query, name, variablesSchema, createdAt: new Date() }
    this.persisted.push(row)
    return row
  }
  async deletePersisted(siteId: string, id: string) {
    const count = this.persisted.length
    this.persisted = this.persisted.filter((row) => row.siteId !== siteId || row.id !== id)
    return this.persisted.length !== count
  }
  async saveSnapshot(row: PlatformRow) {
    const saved = { ...row, id: randomUUID(), createdAt: new Date() }
    this.snapshots.push(saved)
    return saved
  }
  async listSnapshots(siteId: string) { return this.snapshots.filter((row) => row.siteId === siteId).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime()) }
  async getSnapshot(siteId: string, id: string) { return this.snapshots.find((row) => row.siteId === siteId && row.id === id) ?? null }
  async listComments(siteId: string, documentId: string) {
    return this.comments.filter((row) => row.siteId === siteId && row.documentId === documentId)
  }
  async addComment(row: PlatformRow) {
    const saved = { ...row, id: randomUUID(), resolved: false, createdAt: new Date() }
    this.comments.push(saved)
    return saved
  }
  async resolveComment(siteId: string, id: string) {
    const row = this.comments.find((item) => item.siteId === siteId && item.id === id)
    if (row) row.resolved = true
    return row ?? null
  }
  async listMentions(siteId: string, user: string) {
    return this.comments.filter((row) => row.siteId === siteId && !row.resolved && (row.mentions ?? []).includes(user))
  }
}
export class PgContentPlatformStore implements PlatformStore {
  constructor(private db: any) {}
  private rows(result: any): any[] { return result?.rows ?? result ?? [] }
  async listPersisted(siteId: string) {
    return this.rows(await this.db.execute(sql`select id,site_id as "siteId",query_hash as hash,query_text as query,name,variables_schema as "variablesSchema",created_at as "createdAt" from cms_persisted_queries where site_id=${siteId}`))
  }
  async getPersisted(siteId: string, hash: string) {
    return this.rows(await this.db.execute(sql`select id,site_id as "siteId",query_hash as hash,query_text as query,name,variables_schema as "variablesSchema" from cms_persisted_queries where site_id=${siteId} and query_hash=${hash}`))[0] ?? null
  }
  async savePersisted(siteId: string, query: string, name = '', variablesSchema?: Record<string, unknown>) {
    const hash = createHash('sha256').update(query).digest('hex')
    return this.rows(await this.db.execute(sql`insert into cms_persisted_queries(site_id,query_hash,query_text,name,variables_schema) values(${siteId},${hash},${query},${name},${variablesSchema ? JSON.stringify(variablesSchema) : null}::jsonb) on conflict(site_id,query_hash) do update set query_text=excluded.query_text,name=excluded.name,variables_schema=excluded.variables_schema returning id,site_id as "siteId",query_hash as hash,query_text as query,name,variables_schema as "variablesSchema",created_at as "createdAt"`))[0]
  }
  async deletePersisted(siteId: string, id: string) {
    return this.rows(await this.db.execute(sql`delete from cms_persisted_queries where site_id=${siteId} and id=${id} returning id`)).length > 0
  }
  async saveSnapshot(row: PlatformRow) {
    const envName = row.environment === 'production' ? 'production' : row.environment === 'draft' ? 'draft' : 'staging'
    const result = await this.db.execute(sql`insert into cms_staging_releases(site_id,env_name,label,snapshot_json,promoted_from_id) values(${row.siteId},${envName},${row.label ?? `${envName} snapshot`},${JSON.stringify(row.content ?? row.snapshotJson ?? {})}::jsonb,${row.promotedFromId ?? null}) returning id,site_id as "siteId",env_name as environment,label,snapshot_json as content,promoted_from_id as "promotedFromId",created_at as "createdAt"`)
    return this.rows(result)[0]
  }
  async listSnapshots(siteId: string) {
    return this.rows(await this.db.execute(sql`select id,site_id as "siteId",env_name as environment,label,snapshot_json as content,promoted_from_id as "promotedFromId",created_at as "createdAt" from cms_staging_releases where site_id=${siteId} order by created_at desc`))
  }
  async getSnapshot(siteId: string, id: string) {
    return this.rows(await this.db.execute(sql`select id,site_id as "siteId",env_name as environment,label,snapshot_json as content,promoted_from_id as "promotedFromId",created_at as "createdAt" from cms_staging_releases where site_id=${siteId} and id=${id}`))[0] ?? null
  }
  async listComments(siteId: string, documentId: string) {
    return this.rows(await this.db.execute(sql`select id,site_id as "siteId",document_id as "documentId",field_name as "fieldName",author_id as "authorId",author_name as "authorName",body,mentions_json as mentions,resolved,created_at as "createdAt" from cms_field_comments where site_id=${siteId} and document_id=${documentId} order by created_at`))
  }
  async addComment(row: PlatformRow) {
    return this.rows(await this.db.execute(sql`insert into cms_field_comments(site_id,document_id,field_name,author_id,author_name,body,mentions_json) values(${row.siteId},${row.documentId},${row.fieldName ?? null},${row.authorId ?? null},${row.authorName ?? 'Admin'},${row.body},${JSON.stringify(row.mentions ?? [])}::jsonb) returning id,site_id as "siteId",document_id as "documentId",field_name as "fieldName",author_id as "authorId",author_name as "authorName",body,mentions_json as mentions,resolved,created_at as "createdAt"`))[0]
  }
  async resolveComment(siteId: string, id: string) {
    return this.rows(await this.db.execute(sql`update cms_field_comments set resolved=true where site_id=${siteId} and id=${id} returning id,site_id as "siteId",document_id as "documentId",field_name as "fieldName",author_id as "authorId",author_name as "authorName",body,mentions_json as mentions,resolved,created_at as "createdAt"`))[0] ?? null
  }
  async listMentions(siteId: string, user: string) {
    return this.rows(await this.db.execute(sql`select * from cms_field_comments where site_id=${siteId} and resolved=false and mentions_json @> ${JSON.stringify([user])}::jsonb`))
  }
}
