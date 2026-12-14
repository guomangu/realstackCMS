import { index, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsDocuments } from './documents.js'
import { cmsEndUsers } from './end-users.js'
import { cmsSites } from './sites.js'

export const cmsSocialStoryViews = pgTable('cms_social_story_views', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'cascade' }),
  storyDocumentId: uuid('story_document_id').notNull().references(() => cmsDocuments.id, { onDelete: 'cascade' }),
  viewerId: uuid('viewer_id').notNull().references(() => cmsEndUsers.id, { onDelete: 'cascade' }),
  seenAt: timestamp('seen_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('cms_social_story_views_unique_idx').on(table.siteId, table.viewerId, table.storyDocumentId),
  index('cms_social_story_views_story_idx').on(table.siteId, table.storyDocumentId),
])
