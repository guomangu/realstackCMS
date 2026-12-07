CREATE TABLE IF NOT EXISTS cms_bookmarks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE RESTRICT,
  user_id text NOT NULL,
  entity_uid text NOT NULL,
  document_id text NOT NULL,
  slug text,
  title text,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_bookmarks_unique UNIQUE (site_id, user_id, entity_uid, document_id)
);
