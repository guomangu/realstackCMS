import { jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'
export const cmsAnalyticsFunnels = pgTable('cms_analytics_funnels', {
  id: uuid('id').primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'cascade' }),
  name: text('name').notNull(), steps: jsonb('steps').notNull().$type<{ id: string; eventName?: string; path?: string }[]>(),
  range: text('range').notNull().default('7d'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
