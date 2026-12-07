CREATE INDEX IF NOT EXISTS cms_orders_site_status_idx ON cms_orders (site_id, status);
CREATE INDEX IF NOT EXISTS cms_carts_site_token_idx ON cms_carts (site_id, cart_token);
CREATE INDEX IF NOT EXISTS cms_products_site_status_idx ON cms_products (site_id, status);

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cms_products_site_fk') THEN
    ALTER TABLE cms_products ADD CONSTRAINT cms_products_site_fk
      FOREIGN KEY (site_id) REFERENCES cms_sites(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cms_coupons_site_fk') THEN
    ALTER TABLE cms_coupons ADD CONSTRAINT cms_coupons_site_fk
      FOREIGN KEY (site_id) REFERENCES cms_sites(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cms_carts_site_fk') THEN
    ALTER TABLE cms_carts ADD CONSTRAINT cms_carts_site_fk
      FOREIGN KEY (site_id) REFERENCES cms_sites(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cms_orders_site_fk') THEN
    ALTER TABLE cms_orders ADD CONSTRAINT cms_orders_site_fk
      FOREIGN KEY (site_id) REFERENCES cms_sites(id) ON DELETE RESTRICT;
  END IF;
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'cms_orders_cart_fk') THEN
    ALTER TABLE cms_orders ADD CONSTRAINT cms_orders_cart_fk
      FOREIGN KEY (cart_id) REFERENCES cms_carts(id) ON DELETE RESTRICT;
  END IF;
END $$;
