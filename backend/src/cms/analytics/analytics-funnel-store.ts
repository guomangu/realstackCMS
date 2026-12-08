import { eq } from 'drizzle-orm'
import { cmsAnalyticsFunnels } from '../../db/schema-analytics-funnels.js'
import type { AnalyticsRange } from './analytics-store.js'
import type { FunnelStep } from './analytics-funnel-service.js'

export type AnalyticsFunnel = { id: string; siteId: string; name: string; steps: FunnelStep[]; range: AnalyticsRange }
export interface AnalyticsFunnelStore { list(siteId: string): Promise<AnalyticsFunnel[]>; save(funnel: AnalyticsFunnel): Promise<AnalyticsFunnel> }
export class InMemoryAnalyticsFunnelStore implements AnalyticsFunnelStore {
  private rows: AnalyticsFunnel[] = []
  async list(siteId: string) { return this.rows.filter(row => row.siteId === siteId) }
  async save(funnel: AnalyticsFunnel) { this.rows = [...this.rows.filter(row => row.id !== funnel.id), funnel]; return funnel }
}
export class PgAnalyticsFunnelStore implements AnalyticsFunnelStore {
  constructor(private db: any) {}
  async list(siteId: string): Promise<AnalyticsFunnel[]> { return this.db.select().from(cmsAnalyticsFunnels).where(eq(cmsAnalyticsFunnels.siteId, siteId)) }
  async save(funnel: AnalyticsFunnel): Promise<AnalyticsFunnel> {
    return (await this.db.insert(cmsAnalyticsFunnels).values(funnel).onConflictDoUpdate({ target: cmsAnalyticsFunnels.id, set: { name: funnel.name, steps: funnel.steps, range: funnel.range } }).returning())[0]
  }
}
