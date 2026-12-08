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
  if (input.items.length > 500 || new Set(input.items.map((item) => item.id)).size !== input.items.length) throw new Error('Invalid structure reorder batch')
  if (input.items.some((item) => !Number.isSafeInteger(item.sortOrder) || item.sortOrder < 0)) throw new Error('Invalid sort order')
  const rows = await scoped(deps, input.siteId, input.entityUid, input.items.map((item) => item.id))
  if (rows.length !== input.items.length) throw new Error('Structure item missing or outside site scope')
  const byId = new Map(input.items.map((item) => [item.id, item]))
  const known = new Map(rows.map((row) => [row.id, row])), proposed = new Map(input.items.map((item) => [item.id, item.parentId ?? null]))
  for (const start of proposed.keys()) {
    const visited = new Set([start]); let current = start
    for (let depth = 0; depth < 500; depth++) {
      const parentId = proposed.has(current) ? proposed.get(current) : known.get(current)?.data.parentId
      if (typeof parentId !== 'string' || !parentId) break
      if (visited.has(parentId)) throw new Error('Structure parent cycle detected')
      visited.add(parentId)
      if (!known.has(parentId)) {
        const [parent] = await scoped(deps, input.siteId, input.entityUid, [parentId])
        if (!parent) throw new Error('Structure parent missing or outside site scope')
        known.set(parent.id, parent)
      }
      current = parentId
    }
  }
  const updated = await Promise.all(rows.map((row) => {
    const item = byId.get(row.id)!
    return deps.store.updateDocument(row.id, { data: { ...row.data, sortOrder: item.sortOrder, parentId: item.parentId ?? null } })
  }))
  const items = updated.filter((row): row is DocumentRow => Boolean(row))
  return { count: items.length, items }
}
