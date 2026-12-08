CREATE TABLE IF NOT EXISTS cms_analytics_funnels (
  id uuid PRIMARY KEY,
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE CASCADE,
  name text NOT NULL,
  steps jsonb NOT NULL,
  range text NOT NULL DEFAULT '7d',
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_analytics_funnels_site_idx ON cms_analytics_funnels(site_id);
