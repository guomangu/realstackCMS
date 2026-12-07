import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { desc } from 'drizzle-orm'
import { cmsSites } from './sites.js'

export const cmsNotifications = pgTable('cms_notifications', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  recipientHandle: text('recipient_handle').notNull(),
  actorHandle: text('actor_handle'),
  kind: text('kind').notNull().default('mention'),
  entityUid: text('entity_uid'),
  documentId: text('document_id'),
  excerpt: text('excerpt').notNull().default(''),
  readAt: timestamp('read_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('cms_notifications_recipient_idx').on(table.siteId, table.recipientHandle, desc(table.createdAt))])
