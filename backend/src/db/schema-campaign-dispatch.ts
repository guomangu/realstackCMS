import { jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'
export const cmsCampaignDispatches = pgTable('cms_campaign_dispatches', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  idempotencyKey: text('idempotency_key').notNull(), campaignId: text('campaign_id').notNull(), status: text('status').notNull().default('claimed'),
  result: jsonb('result').notNull().default({}), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ idempotency: uniqueIndex('cms_campaign_dispatch_site_key_uq').on(table.siteId, table.idempotencyKey) }))
