import { boolean, index, integer, jsonb, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './sites.js'
export const cmsWorkflows = pgTable('cms_workflows', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id),
  name: text('name').notNull(), entityUids: jsonb('entity_uids').notNull().default([]), requiredStageId: uuid('required_stage_id'),
  isDefault: boolean('is_default').notNull().default(false), createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('cms_workflows_site_idx').on(table.siteId)])
export const cmsWorkflowStages = pgTable('cms_workflow_stages', {
  id: uuid('id').defaultRandom().primaryKey(), workflowId: uuid('workflow_id').notNull().references(() => cmsWorkflows.id),
  name: text('name').notNull(), color: text('color').notNull().default('#888888'), position: integer('position').notNull().default(0),
  permissionsCanMoveFrom: jsonb('permissions_can_move_from').notNull().default([]), permissionsCanMoveTo: jsonb('permissions_can_move_to').notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => [index('cms_workflow_stages_workflow_idx').on(table.workflowId, table.position)])
