import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'

export const cmsMediaFolders = pgTable('cms_media_folders', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id),
  parentId: uuid('parent_id'), name: text('name').notNull(), path: text('path').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (table) => [index('cms_media_folders_site_idx').on(table.siteId)])
