import { and, eq } from 'drizzle-orm'
import { cmsApiCollections } from '../../db/schema-api-collections.js'
import type { ApiCollection, ApiCollectionStore } from './api-collection-service.js'
export class PgApiCollectionStore implements ApiCollectionStore {
  constructor(private db: any) {}
  async list(siteId: string): Promise<ApiCollection[]> { return this.db.select().from(cmsApiCollections).where(eq(cmsApiCollections.siteId, siteId)) }
  async get(siteId: string, id: string): Promise<ApiCollection | null> { return (await this.db.select().from(cmsApiCollections).where(and(eq(cmsApiCollections.siteId, siteId), eq(cmsApiCollections.id, id))))[0] ?? null }
  async save(value: ApiCollection): Promise<ApiCollection> {
    const [existing] = await this.db.select().from(cmsApiCollections).where(and(eq(cmsApiCollections.siteId, value.siteId), eq(cmsApiCollections.id, value.id)))
    if (existing) return (await this.db.update(cmsApiCollections).set({ name: value.name, requests: value.requests, environments: value.environments, updatedAt: new Date() }).where(eq(cmsApiCollections.id, value.id)).returning())[0]
    return (await this.db.insert(cmsApiCollections).values(value).returning())[0]
  }
  async remove(siteId: string, id: string): Promise<boolean> { return (await this.db.delete(cmsApiCollections).where(and(eq(cmsApiCollections.siteId, siteId), eq(cmsApiCollections.id, id))).returning()).length > 0 }
}
