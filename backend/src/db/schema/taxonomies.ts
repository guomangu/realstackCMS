import { sql } from 'drizzle-orm'
import { index, integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'
export const cmsTaxonomies = pgTable('cms_taxonomies', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id), uid: text('uid').notNull(), name: text('name').notNull(), description: text('description'), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => [uniqueIndex('cms_taxonomies_site_uid_idx').on(t.siteId, t.uid).where(sql`deleted_at IS NULL`), index('cms_taxonomies_site_idx').on(t.siteId)])
export const cmsTaxonomyTerms = pgTable('cms_taxonomy_terms', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id), taxonomyId: uuid('taxonomy_id').notNull().references(() => cmsTaxonomies.id), parentId: uuid('parent_id'), slug: text('slug').notNull(), name: text('name').notNull(), position: integer('position').notNull().default(0), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(), deletedAt: timestamp('deleted_at', { withTimezone: true }),
}, (t) => [uniqueIndex('cms_taxonomy_terms_slug_idx').on(t.taxonomyId, t.slug).where(sql`deleted_at IS NULL`), index('cms_taxonomy_terms_tree_idx').on(t.taxonomyId, t.parentId, t.position)])
