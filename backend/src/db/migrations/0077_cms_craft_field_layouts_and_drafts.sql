ALTER TABLE cms_fields
  DROP CONSTRAINT IF EXISTS cms_fields_field_type_check;
ALTER TABLE cms_fields
  ADD CONSTRAINT cms_fields_field_type_check CHECK (field_type IN (
    'string', 'text', 'richtext', 'number', 'integer', 'boolean', 'date',
    'datetime', 'email', 'url', 'slug', 'enum', 'media', 'geo_point',
    'relation', 'json', 'computed', 'component', 'blocks', 'decimal',
    'biginteger', 'time', 'password', 'color', 'taxonomy', 'matrix'
  ));
ALTER TABLE cms_fields ADD COLUMN IF NOT EXISTS tab_name TEXT DEFAULT 'Contenu';
ALTER TABLE cms_fields ADD COLUMN IF NOT EXISTS width_pct INTEGER NOT NULL DEFAULT 100
  CHECK (width_pct IN (25, 50, 75, 100));
ALTER TABLE cms_fields ADD COLUMN IF NOT EXISTS condition_json JSONB;
ALTER TABLE cms_fields ADD COLUMN IF NOT EXISTS help_text TEXT;
ALTER TABLE cms_fields ADD COLUMN IF NOT EXISTS reusable_field_id UUID;

CREATE TABLE IF NOT EXISTS cms_reusable_fields (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  uid TEXT NOT NULL,
  display_name TEXT NOT NULL,
  field_type TEXT NOT NULL,
  config_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  help_text TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(site_id, uid)
);
CREATE TABLE IF NOT EXISTS cms_named_drafts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  document_id UUID NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  data_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  author_id UUID,
  is_autosave BOOLEAN NOT NULL DEFAULT false,
  updated_at TIMESTAMPTZ DEFAULT now()
);
CREATE TABLE IF NOT EXISTS cms_saved_index_views (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id UUID REFERENCES cms_sites(id) ON DELETE RESTRICT,
  entity_uid TEXT NOT NULL,
  name TEXT NOT NULL,
  columns_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  filters_json JSONB NOT NULL DEFAULT '{}'::jsonb,
  sort_by TEXT DEFAULT 'updatedAt',
  sort_dir TEXT DEFAULT 'desc',
  created_at TIMESTAMPTZ DEFAULT now()
);

ALTER TABLE cms_media ADD COLUMN IF NOT EXISTS focal_x DOUBLE PRECISION DEFAULT 0.5;
ALTER TABLE cms_media ADD COLUMN IF NOT EXISTS focal_y DOUBLE PRECISION DEFAULT 0.5;
ALTER TABLE cms_media ADD COLUMN IF NOT EXISTS crop_json JSONB;
ALTER TABLE cms_media ADD COLUMN IF NOT EXISTS rotate_deg INTEGER DEFAULT 0;
