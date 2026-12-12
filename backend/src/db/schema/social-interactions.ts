import { check, index, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { cmsEndUsers } from './end-users.js'
import { cmsSites } from './sites.js'

export const cmsSocialLikes = pgTable('cms_social_likes', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => cmsEndUsers.id, { onDelete: 'cascade' }),
  entityUid: text('entity_uid').notNull(),
  documentId: text('document_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('cms_social_likes_unique_idx').on(table.siteId, table.userId, table.entityUid, table.documentId),
  index('cms_social_likes_post_idx').on(table.siteId, table.entityUid, table.documentId),
])

export const cmsSocialFollows = pgTable('cms_social_follows', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'cascade' }),
  followerId: uuid('follower_id').notNull().references(() => cmsEndUsers.id, { onDelete: 'cascade' }),
  followedId: uuid('followed_id').notNull().references(() => cmsEndUsers.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [
  uniqueIndex('cms_social_follows_unique_idx').on(table.siteId, table.followerId, table.followedId),
  index('cms_social_follows_followed_idx').on(table.siteId, table.followedId),
  check('cms_social_follows_no_self_check', sql`${table.followerId} <> ${table.followedId}`),
])

export const cmsSocialComments = pgTable('cms_social_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'cascade' }),
  entityUid: text('entity_uid').notNull(),
  documentId: text('document_id').notNull(),
  authorId: uuid('author_id').notNull().references(() => cmsEndUsers.id, { onDelete: 'cascade' }),
  authorName: text('author_name').notNull(),
  authorHandle: text('author_handle'),
  body: text('body').notNull(),
  moderationStatus: text('moderation_status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  moderatedAt: timestamp('moderated_at', { withTimezone: true }),
  moderatedBy: text('moderated_by'),
}, (table) => [
  index('cms_social_comments_post_status_idx').on(table.siteId, table.entityUid, table.documentId, table.moderationStatus, table.createdAt),
  index('cms_social_comments_author_idx').on(table.siteId, table.authorId, table.moderationStatus),
  check('cms_social_comments_status_check', sql`${table.moderationStatus} in ('pending', 'approved', 'rejected')`),
  check('cms_social_comments_body_length_check', sql`length(${table.body}) between 1 and 2000`),
])
