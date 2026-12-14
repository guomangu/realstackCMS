import { ApiError } from '../../lib/errors.js'
import type { DocumentRow, DocumentStore } from '../documents/document-store.types.js'
import type { ReleaseItem } from './release-store.js'

export async function activeReleaseDocuments(docStore: DocumentStore, siteId: string, items: ReleaseItem[]): Promise<Map<string, DocumentRow>> {
  const documentItems = items.filter((item) => item.entityUid !== '__page__')
  const ids = [...new Set(documentItems.map((item) => item.docRowId))]
  const docs = ids.length ? await docStore.docsByIds(ids) : []
  if (docs.length !== ids.length || docs.some((doc) => doc.siteId !== siteId || doc.deletedAt)) {
    throw new ApiError(409, 'RELEASE_ENTRY_CONFLICT', 'Release entry is missing or out of scope.')
  }
  return new Map(docs.map((doc) => [doc.id, doc]))
}
