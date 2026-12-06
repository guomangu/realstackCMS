import { randomUUID } from 'node:crypto'
import { and, eq, isNull } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsCanvasComponents, cmsCanvasPatterns, cmsGlobalRegions } from '../../db/schema.js'
import type { CanvasRecord, CanvasStore } from './canvas-store.js'
const patternUid = (v: Record<string, unknown>) => String(v.uid ?? (String(v.name ?? 'pattern').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'pattern') + `-${randomUUID().slice(0, 6)}`)
export function createDrizzleCanvasStore(): CanvasStore {
  const db = () => getDb()
  const list = async (table: any, siteId: string) => await db().select().from(table).where(and(eq(table.siteId, siteId), isNull(table.deletedAt))) as unknown as CanvasRecord[]
  const save = async (table: any, siteId: string, id: string | null, key: string, value: Record<string, unknown>) => {
    const where = id ? and(eq(table.siteId, siteId), eq(table.id, id), isNull(table.deletedAt)) : and(eq(table.siteId, siteId), eq(table[key], value[key]), isNull(table.deletedAt))
    const [existing] = await db().select().from(table).where(where).limit(1)
    const [row] = existing ? await db().update(table).set({ ...value, updatedAt: new Date() }).where(eq(table.id, existing.id)).returning() : await db().insert(table).values({ ...value, siteId }).returning()
    return row as CanvasRecord
  }
  const remove = async (table: any, siteId: string, id: string, key: string) => (await db().update(table).set({ deletedAt: new Date() }).where(and(eq(table.siteId, siteId), eq(table[key], id), isNull(table.deletedAt))).returning()).length > 0
  return { listComponents: (s) => list(cmsCanvasComponents, s), saveComponent: (s, uid, v) => save(cmsCanvasComponents, s, null, 'uid', { ...v, uid }), deleteComponent: (s, uid) => remove(cmsCanvasComponents, s, uid, 'uid'), listRegions: (s) => list(cmsGlobalRegions, s), saveRegion: (s, id, v) => save(cmsGlobalRegions, s, id, 'slug', v), deleteRegion: (s, id) => remove(cmsGlobalRegions, s, id, 'id'), listPatterns: (s) => list(cmsCanvasPatterns, s), savePattern: (s, v, id = null) => save(cmsCanvasPatterns, s, id, 'uid', id ? v : { ...v, uid: patternUid(v) }), deletePattern: (s, id) => remove(cmsCanvasPatterns, s, id, 'id') }
}
