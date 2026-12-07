import{pgTable,text,integer,uuid,boolean,doublePrecision,jsonb}from'drizzle-orm/pg-core';import{cmsSites}from'./schema/sites.js'
export const cmsConsentConfigs=pgTable('cms_consent_cmp',{id:uuid('id').defaultRandom().primaryKey(),siteId:uuid('site_id').notNull().references(()=>cmsSites.id,{onDelete:'restrict'}),version:text('version').notNull(),purposes:jsonb('purposes').notNull().default([])})
