import {
  boolean,
  check,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'
import { cmsSites } from './schema/sites.js'

export type GraphqlVariablesSchema = Record<string, unknown>
export type StagingSnapshot = Record<string, unknown>
export type FieldCommentMention = string

export const cmsPersistedQueries = pgTable(
  'cms_persisted_queries',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
    name: text('name').notNull(),
    queryHash: text('query_hash').notNull(),
    queryText: text('query_text').notNull(),
    variablesSchema: jsonb('variables_schema').$type<GraphqlVariablesSchema>(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({ siteHash: uniqueIndex('cms_persisted_queries_site_hash_idx').on(table.siteId, table.queryHash) }),
)

export const cmsStagingReleases = pgTable(
  'cms_staging_releases',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
    envName: text('env_name').notNull(),
    label: text('label').notNull(),
    snapshotJson: jsonb('snapshot_json').$type<StagingSnapshot>().notNull().default({}),
    promotedFromId: uuid('promoted_from_id'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    environment: check('cms_staging_releases_env_check', sql`${table.envName} IN ('draft', 'staging', 'production')`),
  }),
)

export const cmsFieldComments = pgTable('cms_field_comments', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
  documentId: uuid('document_id').notNull(),
  fieldName: text('field_name').notNull(),
  authorId: uuid('author_id'),
  authorName: text('author_name').notNull(),
  body: text('body').notNull(),
  mentionsJson: jsonb('mentions_json').$type<FieldCommentMention[]>().notNull().default([]),
  resolved: boolean('resolved').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})
