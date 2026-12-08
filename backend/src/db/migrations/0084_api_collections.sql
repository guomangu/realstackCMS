CREATE TABLE IF NOT EXISTS cms_api_collections (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE RESTRICT,
  name text NOT NULL,
  requests jsonb NOT NULL DEFAULT '[]'::jsonb,
  environments jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_api_collections_site_name_uq UNIQUE (site_id, name)
);
