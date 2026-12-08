CREATE TABLE IF NOT EXISTS cms_gift_card_ledger (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE RESTRICT,
  card_id uuid NOT NULL REFERENCES cms_loyalty_gift_cards(id) ON DELETE RESTRICT,
  order_id text,
  idempotency_key text,
  kind text NOT NULL,
  amount_cents integer NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_gift_card_ledger_site_key_uq UNIQUE (site_id, idempotency_key)
);
