import {
  boolean,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'

export type CraftFieldConfig = Record<string, unknown>
export type CraftDraftData = Record<string, unknown>
export type CraftIndexColumn = { key: string; label?: string; width?: number }
export type CraftIndexFilters = Record<string, unknown>
export type CraftFieldLayoutColumns = {
  tabName: string | null
  widthPct: 25 | 50 | 75 | 100
  conditionJson: Record<string, unknown> | null
  helpText: string | null
  reusableFieldId: string | null
}
export type CraftMediaLayoutColumns = {
  focalX: number | null
  focalY: number | null
  cropJson: Record<string, unknown> | null
  rotateDeg: number | null
}

export const cmsReusableFields = pgTable(
  'cms_reusable_fields',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
    uid: text('uid').notNull(),
    displayName: text('display_name').notNull(),
    fieldType: text('field_type').notNull(),
    configJson: jsonb('config_json').$type<CraftFieldConfig>().notNull().default({}),
    helpText: text('help_text'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  },
  (table) => ({
    siteUid: uniqueIndex('cms_reusable_fields_site_uid_idx').on(table.siteId, table.uid),
  }),
)

export const cmsNamedDrafts = pgTable('cms_named_drafts', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
  documentId: uuid('document_id').notNull(),
  name: text('name').notNull(),
  notes: text('notes'),
  dataJson: jsonb('data_json').$type<CraftDraftData>().notNull().default({}),
  authorId: uuid('author_id'),
  isAutosave: boolean('is_autosave').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow(),
})

export const cmsSavedIndexViews = pgTable('cms_saved_index_views', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').references(() => cmsSites.id, { onDelete: 'restrict' }),
  entityUid: text('entity_uid').notNull(),
  name: text('name').notNull(),
  columnsJson: jsonb('columns_json').$type<CraftIndexColumn[]>().notNull().default([]),
  filtersJson: jsonb('filters_json').$type<CraftIndexFilters>().notNull().default({}),
  sortBy: text('sort_by').default('updatedAt'),
  sortDir: text('sort_dir').default('desc'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
})
