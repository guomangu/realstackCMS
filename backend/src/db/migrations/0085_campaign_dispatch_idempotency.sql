CREATE TABLE IF NOT EXISTS cms_campaign_dispatches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE RESTRICT,
  idempotency_key text NOT NULL,
  campaign_id text NOT NULL,
  status text NOT NULL DEFAULT 'claimed',
  result jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_campaign_dispatch_site_key_uq UNIQUE (site_id, idempotency_key)
);
