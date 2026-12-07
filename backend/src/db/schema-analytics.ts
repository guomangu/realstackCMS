import { pgTable, text, timestamp, uuid, jsonb } from 'drizzle-orm/pg-core'
export const cmsAnalyticsEvents = pgTable('cms_analytics_events', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull(),
  eventType: text('event_type').notNull(), eventName: text('event_name'), path: text('path').notNull(),
  referrerHost: text('referrer_host'), utmSource: text('utm_source'), utmMedium: text('utm_medium'),
  utmCampaign: text('utm_campaign'), deviceType: text('device_type'), country: text('country'),
  sessionHash: text('session_hash').notNull(), meta: jsonb('meta').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
