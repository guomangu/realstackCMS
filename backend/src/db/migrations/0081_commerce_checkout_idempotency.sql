ALTER TABLE cms_coupons ADD COLUMN IF NOT EXISTS discount_type text NOT NULL DEFAULT 'percent';
ALTER TABLE cms_coupons ADD COLUMN IF NOT EXISTS discount_value integer;
ALTER TABLE cms_orders ADD COLUMN IF NOT EXISTS idempotency_key text;
CREATE UNIQUE INDEX IF NOT EXISTS cms_orders_site_idempotency_uq ON cms_orders(site_id, idempotency_key);
