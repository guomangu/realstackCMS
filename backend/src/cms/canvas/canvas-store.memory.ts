import { randomUUID } from 'node:crypto'
import type { CanvasRecord, CanvasStore } from './canvas-store.js'
const patternUid = (v: Record<string, unknown>) => String(v.uid ?? (String(v.name ?? 'pattern').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pattern') + `-${randomUUID().slice(0, 6)}`)
export function createMemoryCanvasStore(): CanvasStore {
  const components: CanvasRecord[] = [], regions: CanvasRecord[] = [], patterns: CanvasRecord[] = []
  const save = async (rows: CanvasRecord[], siteId: string, id: string | null, value: Record<string, unknown>, key: 'uid' | 'slug' = 'uid') => {
    let row = rows.find((x) => x.siteId === siteId && (id ? x.id === id : x[key] === value[key]) && !x.deletedAt)
    if (row) Object.assign(row, value); else { row = { ...value, id: randomUUID(), siteId } as CanvasRecord; rows.push(row) }
    return row
  }
  const remove = async (rows: CanvasRecord[], site: string, id: string) => { const row = rows.find((x) => x.siteId === site && (x.id === id || x.uid === id) && !x.deletedAt); if (!row) return false; row.deletedAt = new Date(); return true }
  const list = async (rows: CanvasRecord[], site: string) => rows.filter((x) => x.siteId === site && !x.deletedAt)
  return { listComponents: (s) => list(components, s), saveComponent: (s, uid, v) => save(components, s, null, { ...v, uid }), deleteComponent: (s, id) => remove(components, s, id), listRegions: (s) => list(regions, s), saveRegion: (s, id, v) => save(regions, s, id, v, 'slug'), deleteRegion: (s, id) => remove(regions, s, id), listPatterns: (s) => list(patterns, s), savePattern: (s, v, id = null) => save(patterns, s, id, id ? v : { ...v, uid: patternUid(v) }), deletePattern: (s, id) => remove(patterns, s, id) }
}
