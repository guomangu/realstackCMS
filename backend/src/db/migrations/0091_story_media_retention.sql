CREATE TABLE IF NOT EXISTS cms_story_media_retention (
  site_id uuid NOT NULL,
  media_id uuid NOT NULL,
  storage_key text NOT NULL,
  run_after timestamptz NOT NULL DEFAULT now(),
  lease_until timestamptz,
  attempts integer NOT NULL DEFAULT 0,
  last_error_code text,
  purged_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (site_id, media_id)
);
CREATE INDEX IF NOT EXISTS cms_story_media_retention_due_idx
  ON cms_story_media_retention (run_after, lease_until) WHERE purged_at IS NULL;
CREATE INDEX IF NOT EXISTS cms_media_story_scoped_idx
  ON cms_media (created_at, id) WHERE variants @> '{"storyScoped":true}'::jsonb;
CREATE INDEX IF NOT EXISTS cms_story_expiry_idx
  ON cms_documents ((coalesce(data->>'expires-at', data->>'expiresAt')), site_id)
  WHERE entity_uid = 'story' AND status = 'published' AND deleted_at IS NULL;
CREATE INDEX IF NOT EXISTS cms_story_deleted_idx
  ON cms_documents (deleted_at, site_id) WHERE entity_uid = 'story' AND deleted_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS cms_docs_image_transform_media_idx
  ON cms_documents ((substring(data->>'imageUrl' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE data->>'imageUrl' IS NOT NULL;
CREATE INDEX IF NOT EXISTS cms_docs_media_transform_media_idx
  ON cms_documents ((substring(data->>'mediaUrl' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE data->>'mediaUrl' IS NOT NULL;
CREATE INDEX IF NOT EXISTS cms_docs_image_storage_key_idx
  ON cms_documents ((substring(data->>'imageUrl' FROM '/api/v1/media/([^?#]+)')))
  WHERE data->>'imageUrl' IS NOT NULL;
CREATE INDEX IF NOT EXISTS cms_docs_media_storage_key_idx
  ON cms_documents ((substring(data->>'mediaUrl' FROM '/api/v1/media/([^?#]+)')))
  WHERE data->>'mediaUrl' IS NOT NULL;
CREATE INDEX IF NOT EXISTS cms_docs_media_object_transform_idx
  ON cms_documents ((substring(data->'media'->>'url' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE jsonb_typeof(data->'media') = 'object';
CREATE INDEX IF NOT EXISTS cms_docs_media_array_transform_idx
  ON cms_documents ((substring(data->'media'->0->>'url' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE jsonb_typeof(data->'media') = 'array';
CREATE INDEX IF NOT EXISTS cms_docs_media_object_storage_key_idx
  ON cms_documents ((substring(data->'media'->>'url' FROM '/api/v1/media/([^?#]+)')))
  WHERE jsonb_typeof(data->'media') = 'object';
CREATE INDEX IF NOT EXISTS cms_docs_media_array_storage_key_idx
  ON cms_documents ((substring(data->'media'->0->>'url' FROM '/api/v1/media/([^?#]+)')))
  WHERE jsonb_typeof(data->'media') = 'array';
CREATE INDEX IF NOT EXISTS cms_docs_media_array_string_transform_idx
  ON cms_documents ((substring(data->'media'->0 #>> '{}' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE jsonb_typeof(data->'media'->0) = 'string';
CREATE INDEX IF NOT EXISTS cms_docs_media_array_string_storage_key_idx
  ON cms_documents ((substring(data->'media'->0 #>> '{}' FROM '/api/v1/media/([^?#]+)')))
  WHERE jsonb_typeof(data->'media'->0) = 'string';
CREATE INDEX IF NOT EXISTS cms_docs_media_string_transform_idx
  ON cms_documents ((substring(data->>'media' FROM '/media/([0-9a-f-]{36})/transform')))
  WHERE jsonb_typeof(data->'media') = 'string';
CREATE INDEX IF NOT EXISTS cms_docs_media_string_storage_key_idx
  ON cms_documents ((substring(data->>'media' FROM '/api/v1/media/([^?#]+)')))
  WHERE jsonb_typeof(data->'media') = 'string';
