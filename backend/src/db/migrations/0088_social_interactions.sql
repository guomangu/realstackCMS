CREATE TABLE IF NOT EXISTS cms_social_likes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES cms_end_users(id) ON DELETE CASCADE,
  entity_uid text NOT NULL,
  document_id text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_social_likes_unique UNIQUE (site_id, user_id, entity_uid, document_id)
);
CREATE INDEX IF NOT EXISTS cms_social_likes_post_idx
  ON cms_social_likes(site_id, entity_uid, document_id);

CREATE TABLE IF NOT EXISTS cms_social_follows (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE CASCADE,
  follower_id uuid NOT NULL REFERENCES cms_end_users(id) ON DELETE CASCADE,
  followed_id uuid NOT NULL REFERENCES cms_end_users(id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT cms_social_follows_unique UNIQUE (site_id, follower_id, followed_id),
  CONSTRAINT cms_social_follows_no_self CHECK (follower_id <> followed_id)
);
CREATE INDEX IF NOT EXISTS cms_social_follows_followed_idx
  ON cms_social_follows(site_id, followed_id);

CREATE TABLE IF NOT EXISTS cms_social_comments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE CASCADE,
  entity_uid text NOT NULL,
  document_id text NOT NULL,
  author_id uuid NOT NULL REFERENCES cms_end_users(id) ON DELETE CASCADE,
  author_name text NOT NULL,
  author_handle text,
  body text NOT NULL,
  moderation_status text NOT NULL DEFAULT 'pending',
  created_at timestamptz NOT NULL DEFAULT now(),
  moderated_at timestamptz,
  moderated_by text,
  CONSTRAINT cms_social_comments_status_check CHECK (moderation_status IN ('pending', 'approved', 'rejected')),
  CONSTRAINT cms_social_comments_body_length_check CHECK (length(body) BETWEEN 1 AND 2000)
);
CREATE INDEX IF NOT EXISTS cms_social_comments_post_status_idx
  ON cms_social_comments(site_id, entity_uid, document_id, moderation_status, created_at);
CREATE INDEX IF NOT EXISTS cms_social_comments_author_idx
  ON cms_social_comments(site_id, author_id, moderation_status);
