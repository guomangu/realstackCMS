import { integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'

export const cmsLoyaltyGiftCards=pgTable('cms_loyalty_gift_cards',{id:uuid('id').defaultRandom().primaryKey(),siteId:uuid('site_id').notNull().references(()=>cmsSites.id,{onDelete:'restrict'}),code_hash:text('code_hash').notNull().unique(),balance_cents:integer('balance_cents').notNull().default(0),status:text('status').notNull().default('active'),createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow()})

export const cmsLoyaltyLedger=pgTable('cms_loyalty_ledger',{id:uuid('id').defaultRandom().primaryKey(),siteId:uuid('site_id').notNull().references(()=>cmsSites.id,{onDelete:'restrict'}),account:text('account').notNull(),points:integer('points').notNull(),reason:text('reason').notNull(),createdAt:timestamp('created_at',{withTimezone:true}).notNull().defaultNow()})
