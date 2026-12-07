CREATE TABLE IF NOT EXISTS cms_persisted_queries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  name TEXT NOT NULL,
  query_hash TEXT NOT NULL,
  query_text TEXT NOT NULL,
  variables_schema JSONB,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(site_id, query_hash)
);
CREATE TABLE IF NOT EXISTS cms_staging_releases (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  env_name TEXT NOT NULL CHECK (env_name IN ('draft', 'staging', 'production')),
  label TEXT NOT NULL,
  snapshot_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  promoted_from_id UUID,
  created_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cms_field_comments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  document_id UUID NOT NULL,
  field_name TEXT NOT NULL,
  author_id UUID,
  author_name TEXT NOT NULL,
  body TEXT NOT NULL,
  mentions_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  resolved BOOLEAN NOT NULL DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now()
);
