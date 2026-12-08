import type { DocumentRow, DocumentStore } from './document-store.types.js'

export interface StructureDocumentDeps { store: Pick<DocumentStore, 'docsByIds' | 'updateDocument'> }
export interface InlinePatchInput { siteId: string; entityUid: string; id: string; title?: string; status?: string; slug?: string }
export interface ReorderInput { siteId: string; entityUid: string; items: { id: string; sortOrder: number; parentId?: string | null }[] }
async function scoped(deps: StructureDocumentDeps, siteId: string, entityUid: string, ids: string[]): Promise<DocumentRow[]> {
  return (await deps.store.docsByIds([...new Set(ids)])).filter((row) => row.siteId === siteId && row.entityUid === entityUid)
}
export async function patchInlineDocument(deps: StructureDocumentDeps, input: InlinePatchInput): Promise<DocumentRow | null> {
  const [row] = await scoped(deps, input.siteId, input.entityUid, [input.id])
  if (!row) return null
  const patch: Partial<DocumentRow> = {}
  if (input.title !== undefined) patch.data = { ...row.data, title: input.title }
  if (input.status !== undefined) patch.status = input.status
  if (input.slug !== undefined) patch.slug = input.slug
  return deps.store.updateDocument(row.id, patch)
}
export async function reorderStructureDocuments(deps: StructureDocumentDeps, input: ReorderInput): Promise<{ count: number; items: DocumentRow[] }> {
  const rows = await scoped(deps, input.siteId, input.entityUid, input.items.map((item) => item.id))
  const byId = new Map(input.items.map((item) => [item.id, item]))
  const updated = await Promise.all(rows.map((row) => {
    const item = byId.get(row.id)!
    return deps.store.updateDocument(row.id, { data: { ...row.data, sortOrder: item.sortOrder, parentId: item.parentId ?? null } })
  }))
  const items = updated.filter((row): row is DocumentRow => Boolean(row))
  return { count: items.length, items }
}
