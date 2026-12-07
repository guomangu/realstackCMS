import { sql } from 'drizzle-orm'
import type { CraftRow } from './craft-store-types.js'

const rows = (result: any) => result?.rows ?? result ?? []

export class CraftStorePgAdapter {
  constructor(private db: any) {}
  async listReusable(siteId: string) {
    return rows(await this.db.execute(sql`select id,site_id as "siteId",uid as name,
      display_name as label,field_type as "fieldType",config_json as config
      from cms_reusable_fields where site_id=${siteId} order by display_name`))
  }
  async createReusable(input: CraftRow) {
    return rows(await this.db.execute(sql`insert into cms_reusable_fields(site_id,uid,display_name,
      field_type,config_json,help_text) values(${input.siteId},${input.name},${input.label},
      ${input.fieldType},${JSON.stringify(input.config??{})}::jsonb,${input.helpText??null})
      returning id,site_id as "siteId",uid as name,display_name as label,field_type as "fieldType",
      config_json as config`))[0]
  }
  async deleteReusable(siteId: string, id: string) {
    return rows(await this.db.execute(sql`delete from cms_reusable_fields where site_id=${siteId} and id=${id} returning id`)).length > 0
  }
  async listDrafts(siteId: string, documentId: string) {
    return rows(await this.db.execute(sql`select id,site_id as "siteId",document_id as "documentId",
      name,data_json as content,notes,is_autosave as "isAutosave",updated_at as "updatedAt"
      from cms_named_drafts where site_id=${siteId} and document_id=${documentId} order by updated_at desc`))
  }
  async saveDraft(input: CraftRow) {
    const old = input.isAutosave ? rows(await this.db.execute(sql`select id from cms_named_drafts
      where site_id=${input.siteId} and document_id=${input.documentId} and is_autosave=true limit 1`))[0] : null
    if (old) return rows(await this.db.execute(sql`update cms_named_drafts set name=${input.name??'Autosave'},
      data_json=${JSON.stringify(input.content??{})}::jsonb,notes=${input.notes??''},updated_at=now()
      where id=${old.id} returning id,site_id as "siteId",document_id as "documentId",name,
      data_json as content,notes,is_autosave as "isAutosave",updated_at as "updatedAt"`))[0]
    return rows(await this.db.execute(sql`insert into cms_named_drafts(site_id,document_id,name,data_json,notes,is_autosave)
      values(${input.siteId},${input.documentId},${input.name??'Draft'},${JSON.stringify(input.content??{})}::jsonb,
      ${input.notes??''},${Boolean(input.isAutosave)}) returning id,site_id as "siteId",document_id as "documentId",
      name,data_json as content,notes,is_autosave as "isAutosave",updated_at as "updatedAt"`))[0]
  }
  async findDraft(siteId: string, documentId: string, id: string) {
    return rows(await this.db.execute(sql`select * from cms_named_drafts where site_id=${siteId} and document_id=${documentId} and id=${id}`))[0]??null
  }
  async listViews(siteId: string, entityUid?: string) {
    const filter = entityUid ? sql`and entity_uid=${entityUid}` : sql``
    return rows(await this.db.execute(sql`select id,site_id as "siteId",entity_uid as "entityUid",name,
      jsonb_build_object('columns',columns_json,'filters',filters_json,'sortBy',sort_by,'sortDir',sort_dir) as config
      from cms_saved_index_views where site_id=${siteId} ${filter} order by name`))
  }
  async createView(input: CraftRow) {
    const c=input.config??{}
    return rows(await this.db.execute(sql`insert into cms_saved_index_views(site_id,entity_uid,name,columns_json,filters_json,sort_by,sort_dir)
      values(${input.siteId},${input.entityUid},${input.name},${JSON.stringify(c.columns??[])}::jsonb,
      ${JSON.stringify(c.filters??{})}::jsonb,${c.sortBy??'updatedAt'},${c.sortDir??'desc'})
      returning id,site_id as "siteId",entity_uid as "entityUid",name,
      jsonb_build_object('columns',columns_json,'filters',filters_json,'sortBy',sort_by,'sortDir',sort_dir) as config`))[0]
  }
  async deleteView(siteId: string, id: string) {
    return rows(await this.db.execute(sql`delete from cms_saved_index_views where site_id=${siteId} and id=${id} returning id`)).length > 0
  }
  async listRevisions(siteId: string, documentId: string) {
    return rows(await this.db.execute(sql`select r.*,d.entity_uid as "entityUid" from cms_document_revisions r join cms_documents d on d.id=r.doc_row_id
      where d.site_id=${siteId} and d.document_id=${documentId} order by r.created_at desc`))
  }
  async restoreRevision(siteId: string, documentId: string, id: string) {
    return rows(await this.db.execute(sql`select r.*,d.entity_uid as "entityUid" from cms_document_revisions r join cms_documents d on d.id=r.doc_row_id
      where d.site_id=${siteId} and d.document_id=${documentId} and r.id=${id}`))[0]??null
  }
}
