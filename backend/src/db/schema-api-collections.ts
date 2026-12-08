import { jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'
export const cmsApiCollections = pgTable('cms_api_collections', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  name: text('name').notNull(), requests: jsonb('requests').notNull().default([]), environments: jsonb('environments').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ siteName: uniqueIndex('cms_api_collections_site_name_uq').on(table.siteId, table.name) }))
