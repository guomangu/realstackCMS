import { integer, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'
import { cmsLoyaltyGiftCards } from './schema-loyalty.js'
export const cmsGiftCardLedger = pgTable('cms_gift_card_ledger', {
  id: uuid('id').defaultRandom().primaryKey(), siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  cardId: uuid('card_id').notNull().references(() => cmsLoyaltyGiftCards.id, { onDelete: 'restrict' }), orderId: text('order_id'),
  idempotencyKey: text('idempotency_key'), kind: text('kind').notNull(), amountCents: integer('amount_cents').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ debitKey: uniqueIndex('cms_gift_card_ledger_site_key_uq').on(table.siteId, table.idempotencyKey) }))
