import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'

export const cmsEntityGroups = pgTable('cms_entity_groups', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id),
  section: text('section').notNull().default('collection'),
  parentId: uuid('parent_id'),
  name: text('name').notNull(),
  position: integer('position').notNull().default(0),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('cms_entity_groups_site_idx').on(table.siteId, table.position)])
