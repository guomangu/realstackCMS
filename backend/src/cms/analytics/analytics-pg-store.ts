import { InMemoryAnalyticsStore, type AnalyticsEventInput, type AnalyticsRange, type AnalyticsSummary, type AnalyticsStore, type PublicPopularPage } from './analytics-store.js'
import { cmsAnalyticsEvents } from '../../db/schema-analytics.js'
export class PgAnalyticsStore implements AnalyticsStore {
  constructor(private readonly db: any) {}
  async collect(event: AnalyticsEventInput) { await this.db.insert(cmsAnalyticsEvents).values({ ...event, meta: event.meta ?? {} }) }
  async exportEvents(siteId: string, _range: AnalyticsRange): Promise<AnalyticsEventInput[]> { return this.db.select().from(cmsAnalyticsEvents).where((await import('drizzle-orm')).eq(cmsAnalyticsEvents.siteId, siteId)) }
  private async memory(siteId: string, range: AnalyticsRange) { const store = new InMemoryAnalyticsStore(); for (const e of await this.exportEvents(siteId, range)) await store.collect(e); return store }
  async getSummary(siteId: string, range: AnalyticsRange): Promise<AnalyticsSummary> { return (await this.memory(siteId, range)).getSummary(siteId, range) }
  async getPublicTopPages(siteId: string, limit = 5): Promise<PublicPopularPage[]> { return (await this.memory(siteId, '30d')).getPublicTopPages(siteId, limit) }
}
