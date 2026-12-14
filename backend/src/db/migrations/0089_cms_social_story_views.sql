CREATE TABLE IF NOT EXISTS cms_social_story_views (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE CASCADE,
  story_document_id uuid NOT NULL REFERENCES cms_documents(id) ON DELETE CASCADE,
  viewer_id uuid NOT NULL REFERENCES cms_end_users(id) ON DELETE CASCADE,
  seen_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_social_story_views_unique UNIQUE (site_id, viewer_id, story_document_id)
);
CREATE INDEX IF NOT EXISTS cms_social_story_views_story_idx
  ON cms_social_story_views(site_id, story_document_id);
