import { and, desc, eq, ilike, isNull, sql } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsMedia } from '../../db/schema.js'
import { mergeMediaVariants } from './media-repo.js'
import type { MediaDamRecord, MediaDamStore, MediaFilters } from './media-dam-store.js'

const map = (r: typeof cmsMedia.$inferSelect): MediaDamRecord => ({ ...r, sizeBytes: Number(r.sizeBytes), focalX: Number(r.focalX), focalY: Number(r.focalY), folderId: r.folderId ?? null, caption: r.caption ?? '', blurhash: r.blurhash ?? null, width: r.width ?? null, height: r.height ?? null, variants: (r.variants ?? {}) as Record<string, unknown> })
const whereFor = (siteId: string, f: MediaFilters) => and(eq(cmsMedia.siteId, siteId), isNull(cmsMedia.deletedAt), ...(f.q ? [ilike(cmsMedia.filename, `%${f.q}%`)] : []), ...(f.mimePrefix ? [sql`${cmsMedia.mimeType} LIKE ${`${f.mimePrefix}%`}`] : []), ...(f.folderId ? [eq(cmsMedia.folderId, f.folderId)] : []))
export function createDrizzleMediaDamStore(): MediaDamStore {
  return {
    list: async (siteId, f) => { const where = whereFor(siteId, f); const rows = await getDb().select().from(cmsMedia).where(where).orderBy(f.sort === 'filename' ? cmsMedia.filename : desc(cmsMedia.createdAt)).limit(Math.min(f.limit ?? 100, 500)).offset(f.offset ?? 0); const [total] = await getDb().select({ total: sql<number>`count(*)` }).from(cmsMedia).where(where); return { items: rows.map(map), total: Number(total?.total ?? 0) } },
    patch: async (siteId, id, patch) => { const values = patch.variants === undefined ? patch : { ...patch, variants: mergeMediaVariants(patch.variants) }; const [row] = await getDb().update(cmsMedia).set(values).where(and(eq(cmsMedia.siteId, siteId), eq(cmsMedia.id, id), isNull(cmsMedia.deletedAt))).returning(); return row ? map(row) : null },
    move: async (siteId, ids, folderId) => (await getDb().update(cmsMedia).set({ folderId }).where(and(eq(cmsMedia.siteId, siteId), sql`${cmsMedia.id} = ANY(${ids})`, isNull(cmsMedia.deletedAt))).returning()).length,
    delete: async (siteId, ids) => { const rows = await getDb().update(cmsMedia).set({ deletedAt: new Date() }).where(and(eq(cmsMedia.siteId, siteId), sql`${cmsMedia.id} = ANY(${ids})`, isNull(cmsMedia.deletedAt))).returning(); return rows.map(map) },
  }
}
