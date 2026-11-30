import { and, eq, isNull, sql } from 'drizzle-orm'
import { getDb } from '../db/client.js'
import { cmsDocumentRelations, cmsDocuments } from '../db/schema.js'

export interface CmsSinkInput {
  siteId: string
  entityUid: string
  externalSource: string
  externalId: string
  data: Record<string, unknown>
  slug?: string | null
  status?: string
  locale?: string
  searchText?: string
}

export interface CmsSinkResult {
  id: string
  created: boolean
}

/** Port minimal pour tests : upsert par (site_id, entity_uid, external_source, external_id). */
export interface CmsSinkStore {
  findByExternal: (input: { siteId: string; entityUid: string; externalSource: string; externalId: string }) => Promise<{ id: string } | null>
  insertDoc: (input: CmsSinkInput & { documentId: string }) => Promise<{ id: string }>
  updateDoc: (id: string, input: Partial<CmsSinkInput>) => Promise<void>
  link: (entry: { sourceDocId: string; fieldName: string; targetDocId: string; position: number }) => Promise<void>
}

/** Upsert idempotent d'un document ing\u00e9r\u00e9 par un adaptateur externe + liens enfants. */
export async function upsertDocument(store: CmsSinkStore, input: CmsSinkInput): Promise<CmsSinkResult> {
  const existing = await store.findByExternal(input)
  if (existing) {
    await store.updateDoc(existing.id, { data: input.data, slug: input.slug ?? null, status: input.status ?? 'published', searchText: input.searchText ?? '' })
    return { id: existing.id, created: false }
  }
  const row = await store.insertDoc({ ...input, documentId: crypto.randomUUID(), status: input.status ?? 'published' })
  return { id: row.id, created: true }
}

/** Relie des documents enfants \u00e0 un parent (cms_document_relations). */
export async function linkChildren(
  store: CmsSinkStore,
  parent: { siteId: string; sourceDocId: string; sourceEntityUid: string },
  fieldName: string,
  children: { targetDocId: string; targetEntityUid: string }[]
): Promise<void> {
  for (const [position, child] of children.entries()) {
    await store.link({ sourceDocId: parent.sourceDocId, fieldName, targetDocId: child.targetDocId, position })
  }
  void parent.siteId
  void parent.sourceEntityUid
}

/** Impl\u00e9mentation Drizzle du CmsSinkStore (upsert sur l'index partiel externe). */
export function createDrizzleCmsSinkStore(): CmsSinkStore {
  const db = () => getDb()
  return {
    findByExternal: async (input) => {
      const [row] = await db()
        .select({ id: cmsDocuments.id })
        .from(cmsDocuments)
        .where(
          and(
            eq(cmsDocuments.siteId, input.siteId),
            eq(cmsDocuments.entityUid, input.entityUid),
            eq(cmsDocuments.externalSource, input.externalSource),
            eq(cmsDocuments.externalId, input.externalId),
            isNull(cmsDocuments.deletedAt)
          )
        )
        .limit(1)
      return row ?? null
    },
    insertDoc: async (input) => {
      const [row] = await db()
        .insert(cmsDocuments)
        .values({
          documentId: input.documentId,
          siteId: input.siteId,
          entityTypeId: sql`(SELECT id FROM cms_entity_types WHERE site_id = ${input.siteId} AND uid = ${input.entityUid} AND deleted_at IS NULL)`,
          entityUid: input.entityUid,
          slug: input.slug ?? null,
          locale: input.locale ?? 'fr',
          status: input.status ?? 'published',
          data: input.data,
          searchText: input.searchText ?? '',
          searchVector: sql`to_tsvector('french', ${input.searchText ?? ''})`,
          externalSource: input.externalSource,
          externalId: input.externalId,
        })
        .returning({ id: cmsDocuments.id })
      return row
    },
    updateDoc: async (id, input) => {
      await db()
        .update(cmsDocuments)
        .set({ ...input, updatedAt: new Date(), searchVector: sql`to_tsvector('french', ${input.searchText ?? ''})` })
        .where(eq(cmsDocuments.id, id))
    },
    link: async (entry) => {
      await db()
        .insert(cmsDocumentRelations)
        .values({
          siteId: sql`(SELECT site_id FROM cms_documents WHERE id = ${entry.sourceDocId})`,
          sourceDocId: entry.sourceDocId,
          sourceEntityUid: sql`(SELECT entity_uid FROM cms_documents WHERE id = ${entry.sourceDocId})`,
          fieldName: entry.fieldName,
          targetDocId: entry.targetDocId,
          targetEntityUid: sql`(SELECT entity_uid FROM cms_documents WHERE id = ${entry.targetDocId})`,
          position: entry.position,
        })
        .onConflictDoNothing()
    },
  }
}
