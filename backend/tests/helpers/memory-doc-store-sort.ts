import type { DocumentRow } from '../../src/cms/documents/document-store.types.js'
import type { SortClause } from '../../src/cms/documents/sort-pagination.js'
export function haversineMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const r = 6_371_000
  const dLat = ((lat2 - lat1) * Math.PI) / 180
  const dLng = ((lng2 - lng1) * Math.PI) / 180
  const a = Math.sin(dLat / 2) ** 2 + Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) ** 2
  return 2 * r * Math.asin(Math.sqrt(a))
}
const sysValue = (doc: DocumentRow, field: string): unknown =>
  ({
    id: doc.id,
    documentId: doc.documentId,
    entityUid: doc.entityUid,
    slug: doc.slug,
    locale: doc.locale,
    status: doc.status,
    version: doc.version,
    createdAt: new Date(doc.createdAt).getTime(),
    updatedAt: new Date(doc.updatedAt).getTime(),
    publishedAt: doc.publishedAt ? new Date(doc.publishedAt).getTime() : null,
  })[field] ?? doc.data[field]
export function sortRows(rows: DocumentRow[], sort: SortClause[]): DocumentRow[] {
  return [...rows].sort((a, b) => {
    for (const clause of sort) {
      const va = sysValue(a, clause.field)
      const vb = sysValue(b, clause.field)
      if (va === vb) continue
      const cmp = va === null || va === undefined ? -1 : vb === null || vb === undefined ? 1 : va < (vb as never) ? -1 : 1
      return clause.dir === 'asc' ? cmp : -cmp
    }
    return 0
  })
}
