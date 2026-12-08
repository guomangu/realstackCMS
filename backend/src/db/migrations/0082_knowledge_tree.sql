ALTER TABLE cms_glossary_terms ADD COLUMN IF NOT EXISTS parent_id uuid;
ALTER TABLE cms_glossary_terms DROP CONSTRAINT IF EXISTS cms_glossary_terms_parent_fk;
ALTER TABLE cms_glossary_terms ADD CONSTRAINT cms_glossary_terms_parent_fk
  FOREIGN KEY (parent_id) REFERENCES cms_glossary_terms(id) ON DELETE RESTRICT;
CREATE INDEX IF NOT EXISTS cms_glossary_parent_idx ON cms_glossary_terms(site_id, parent_id);
