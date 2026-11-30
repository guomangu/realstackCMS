import { and, desc, eq, sql } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsRedirects } from '../../db/schema.js'
import type { RedirectDef, RedirectInput, RedirectStore } from './redirect-store.js'

const rowToRedirect = (r: Record<string, unknown>): RedirectDef => ({
  id: String(r.id),
  siteId: String(r.siteId),
  sourcePath: String(r.sourcePath),
  targetPath: String(r.targetPath),
  statusCode: Number(r.statusCode),
  isRegex: Boolean(r.isRegex),
  hitCount: Number(r.hitCount ?? 0),
  createdAt: new Date(r.createdAt as string | Date).toISOString(),
})

/** RedirectStore Drizzle/Postgres. */
export function createDrizzleRedirectStore(): RedirectStore {
  const db = () => getDb()
  return {
    create: async (siteId, input) => {
      const [row] = await db()
        .insert(cmsRedirects)
        .values({ siteId, sourcePath: input.sourcePath, targetPath: input.targetPath, statusCode: input.statusCode, isRegex: input.isRegex ?? false })
        .returning()
      return rowToRedirect(row as unknown as Record<string, unknown>)
    },
    listBySite: async (siteId) => {
      const rows = await db().select().from(cmsRedirects).where(eq(cmsRedirects.siteId, siteId)).orderBy(desc(cmsRedirects.createdAt))
      return rows.map((r) => rowToRedirect(r as unknown as Record<string, unknown>))
    },
    findBySource: async (siteId, sourcePath) => {
      const [row] = await db().select().from(cmsRedirects).where(and(eq(cmsRedirects.siteId, siteId), eq(cmsRedirects.sourcePath, sourcePath))).limit(1)
      return row ? rowToRedirect(row as unknown as Record<string, unknown>) : null
    },
    delete: async (id) => {
      await db().delete(cmsRedirects).where(eq(cmsRedirects.id, id))
    },
    incrementHits: async (id) => {
      await db().update(cmsRedirects).set({ hitCount: sql`${cmsRedirects.hitCount} + 1` }).where(eq(cmsRedirects.id, id))
    },
  }
}
