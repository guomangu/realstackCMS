import{pgTable,text,integer,timestamp,uuid,jsonb}from'drizzle-orm/pg-core'
export const cmsSeoAudits=pgTable('cms_seo_audits',{id:uuid('id').defaultRandom().primaryKey(),siteId:uuid('site_id').notNull(),path:text('path').notNull(),score:integer('score').notNull(),issues:jsonb('issues').notNull().default([]),createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow()})
