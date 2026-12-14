import { sql } from 'drizzle-orm'
import { index, integer, pgTable, primaryKey, text, timestamp, uuid } from 'drizzle-orm/pg-core'

export const cmsStoryMediaRetention = pgTable('cms_story_media_retention', {
  siteId: uuid('site_id').notNull(),
  mediaId: uuid('media_id').notNull(),
  storageKey: text('storage_key').notNull(),
  runAfter: timestamp('run_after', { withTimezone: true }).notNull().defaultNow(),
  leaseUntil: timestamp('lease_until', { withTimezone: true }),
  attempts: integer('attempts').notNull().default(0),
  lastErrorCode: text('last_error_code'),
  purgedAt: timestamp('purged_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  primaryKey({ columns: [table.siteId, table.mediaId], name: 'cms_story_media_retention_pkey' }),
  index('cms_story_media_retention_due_idx').on(table.runAfter, table.leaseUntil).where(sql`purged_at IS NULL`),
])
