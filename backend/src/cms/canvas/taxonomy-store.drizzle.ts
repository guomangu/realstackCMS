import { and, asc, eq, isNull } from 'drizzle-orm'
import { getDb } from '../../db/client.js'
import { cmsTaxonomies, cmsTaxonomyTerms } from '../../db/schema.js'
import type { TaxonomyStore } from './taxonomy-store.js'
export function createDrizzleTaxonomyStore(): TaxonomyStore {
  const db = () => getDb()
  return { list: async (site) => db().select().from(cmsTaxonomies).where(and(eq(cmsTaxonomies.siteId, site), isNull(cmsTaxonomies.deletedAt))),
    listTerms: async (site, id) => db().select().from(cmsTaxonomyTerms).where(and(eq(cmsTaxonomyTerms.siteId, site), eq(cmsTaxonomyTerms.taxonomyId, id), isNull(cmsTaxonomyTerms.deletedAt))).orderBy(asc(cmsTaxonomyTerms.position)),
    create: async (site, v) => (await db().insert(cmsTaxonomies).values({ siteId: site, uid: v.uid!, name: v.name!, description: v.description }).returning())[0],
    remove: async (site, id) => (await db().update(cmsTaxonomies).set({ deletedAt: new Date() }).where(and(eq(cmsTaxonomies.siteId, site), eq(cmsTaxonomies.id, id), isNull(cmsTaxonomies.deletedAt))).returning()).length > 0,
    addTerm: async (site, id, v) => (await db().insert(cmsTaxonomyTerms).values({ siteId: site, taxonomyId: id, slug: v.slug!, name: v.name!, position: v.position ?? 0, parentId: v.parentId }).returning())[0],
    removeTerm: async (site, id) => (await db().update(cmsTaxonomyTerms).set({ deletedAt: new Date() }).where(and(eq(cmsTaxonomyTerms.siteId, site), eq(cmsTaxonomyTerms.id, id), isNull(cmsTaxonomyTerms.deletedAt))).returning()).length > 0 }
}
