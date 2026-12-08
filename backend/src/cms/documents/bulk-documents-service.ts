import type { DocumentStore, DocumentRow } from './document-store.types.js'
import { csvCell } from '../../lib/csv.js'

export type BulkDocumentAction = 'publish' | 'unpublish' | 'archive' | 'exportCsv' | 'exportJson'
export interface BulkDocumentDeps { store: Pick<DocumentStore, 'docsByIds' | 'updateDocument'> }
export interface BulkDocumentInput { siteId: string; entityUid: string; ids: string[]; action: BulkDocumentAction }
export async function executeBulkDocumentAction(deps: BulkDocumentDeps, input: BulkDocumentInput): Promise<{ count: number; items?: DocumentRow[]; content?: string }> {
  const wanted = [...new Set(input.ids)].slice(0, 500)
  const rows = (await deps.store.docsByIds(wanted)).filter((row) => row.siteId === input.siteId && row.entityUid === input.entityUid && wanted.includes(row.id))
  if (input.action === 'exportJson') return { count: rows.length, items: rows }
  if (input.action === 'exportCsv') {
    const fields = ['id', 'entityUid', 'status', 'slug', 'updatedAt']
    const content = [fields.map(csvCell).join(','), ...rows.map((row) => fields.map((field) => csvCell(row[field as keyof DocumentRow])).join(','))].join('\r\n')
    return { count: rows.length, content }
  }
  const status = input.action === 'publish' ? 'published' : input.action === 'unpublish' ? 'draft' : 'archived'
  const changed = await Promise.all(rows.map((row) => deps.store.updateDocument(row.id, { status })))
  return { count: changed.filter(Boolean).length, items: changed.filter((row): row is DocumentRow => Boolean(row)) }
}
