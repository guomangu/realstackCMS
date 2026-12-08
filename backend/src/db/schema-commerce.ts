import { boolean, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core'
import { cmsSites } from './schema/sites.js'

export const cmsProducts = pgTable('cms_products', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  slug: text('slug').notNull(), title: text('title').notNull(), description: text('description'),
  priceCents: integer('price_cents').notNull(), currency: text('currency').notNull().default('EUR'),
  stock: integer('stock').notNull().default(0), sku: text('sku'), status: text('status').notNull().default('draft'),
  meta: jsonb('meta').notNull().default({}),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ siteStatus: index('cms_products_site_status_idx').on(table.siteId, table.status) }))

export const cmsCoupons = pgTable('cms_coupons', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  code: text('code').notNull(), percentOff: integer('percent_off').notNull(),
  discountType: text('discount_type').notNull().default('percent'), discountValue: integer('discount_value'),
  active: boolean('active').notNull().default(true),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ siteCode: uniqueIndex('cms_coupons_site_code_uq').on(table.siteId, table.code) }))

export const cmsCarts = pgTable('cms_carts', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  cartToken: text('cart_token').notNull(), currency: text('currency').notNull().default('EUR'),
  couponCode: text('coupon_code'), items: jsonb('items').notNull().default([]),
  status: text('status').notNull().default('active'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ siteToken: index('cms_carts_site_token_idx').on(table.siteId, table.cartToken) }))

export const cmsOrders = pgTable('cms_orders', {
  id: uuid('id').defaultRandom().primaryKey(),
  siteId: uuid('site_id').notNull().references(() => cmsSites.id, { onDelete: 'restrict' }),
  orderNumber: text('order_number').notNull(),
  idempotencyKey: text('idempotency_key'),
  cartId: uuid('cart_id').references(() => cmsCarts.id, { onDelete: 'restrict' }),
  customerEmail: text('customer_email').notNull(), items: jsonb('items').notNull().default([]),
  subtotalCents: integer('subtotal_cents').notNull(), discountCents: integer('discount_cents').notNull().default(0),
  totalCents: integer('total_cents').notNull(), currency: text('currency').notNull().default('EUR'),
  paymentProvider: text('payment_provider').notNull().default('manual'),
  paymentStatus: text('payment_status').notNull().default('pending'), status: text('status').notNull().default('pending'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, (table) => ({ siteStatus: index('cms_orders_site_status_idx').on(table.siteId, table.status), idempotency: uniqueIndex('cms_orders_site_idempotency_uq').on(table.siteId, table.idempotencyKey) }))
