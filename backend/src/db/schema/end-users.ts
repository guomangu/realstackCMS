import { boolean, index, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'
export const cmsEndUserRoles = pgTable('cms_end_user_roles', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id),
  slug: text('slug').notNull(), name: text('name').notNull(), description: text('description').notNull().default(''),
  permissions: jsonb('permissions').notNull().default([]), isSystem: boolean('is_system').notNull().default(false), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('cms_end_user_roles_site_slug_idx').on(table.siteId, table.slug)])
export const cmsEndUsers = pgTable('cms_end_users', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id),
  email: text('email').notNull(), username: text('username'), passwordHash: text('password_hash').notNull(), roleSlug: text('role_slug').notNull().default('authenticated'),
  confirmed: boolean('confirmed').notNull().default(false), blocked: boolean('blocked').notNull().default(false), resetTokenHash: text('reset_token_hash'), resetExpiresAt: timestamp('reset_expires_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [uniqueIndex('cms_end_users_site_email_idx').on(table.siteId, table.email), index('cms_end_users_site_idx').on(table.siteId)])
