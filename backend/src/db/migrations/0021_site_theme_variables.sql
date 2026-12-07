-- Variables personnalisées pour thèmes de site.
ALTER TABLE cms_sites ADD COLUMN IF NOT EXISTS site_variables jsonb NOT NULL DEFAULT '{}'::jsonb;
