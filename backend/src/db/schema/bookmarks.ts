import { pgTable, text, timestamp, unique, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'

export const cmsBookmarks = pgTable('cms_bookmarks', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  userId: text('user_id').notNull(),
  entityUid: text('entity_uid').notNull(),
  documentId: text('document_id').notNull(),
  slug: text('slug'),
  title: text('title'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [unique('cms_bookmarks_unique').on(table.siteId, table.userId, table.entityUid, table.documentId)])
