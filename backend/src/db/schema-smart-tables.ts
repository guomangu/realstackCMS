import{pgTable,text,integer,uuid,boolean,doublePrecision,jsonb}from'drizzle-orm/pg-core';import{cmsSites}from'./schema/sites.js'
export const cmsSmartTables=pgTable('cms_smart_tables',{id:uuid('id').defaultRandom().primaryKey(),siteId:uuid('site_id').notNull().references(()=>cmsSites.id,{onDelete:'restrict'}),name:text('name').notNull(),columns:jsonb('columns').notNull().default([])})
