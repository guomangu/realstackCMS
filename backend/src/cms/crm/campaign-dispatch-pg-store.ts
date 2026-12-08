import { and, eq } from 'drizzle-orm'
import { cmsCampaignDispatches } from '../../db/schema-campaign-dispatch.js'
import type { CampaignDispatchStore, DispatchResult } from './audience-segment-service.js'
export class PgCampaignDispatchStore implements CampaignDispatchStore {
  constructor(private db: any) {}
  async claim(siteId: string, key: string, campaignId: string) {
    const rows = await this.db.insert(cmsCampaignDispatches).values({ siteId, idempotencyKey: key, campaignId }).onConflictDoNothing().returning({ id: cmsCampaignDispatches.id })
    return rows.length > 0
  }
  async complete(siteId: string, key: string, result: DispatchResult) {
    await this.db.update(cmsCampaignDispatches).set({ status: 'completed', result }).where(and(eq(cmsCampaignDispatches.siteId, siteId), eq(cmsCampaignDispatches.idempotencyKey, key)))
  }
}
