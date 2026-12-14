-- Mark only Story media not shared by any other active CMS document.
UPDATE cms_media AS media
SET variants = media.variants || '{"storyScoped":true}'::jsonb
WHERE media.deleted_at IS NULL
  AND media.variants->'storyScoped' IS DISTINCT FROM 'true'::jsonb
  AND EXISTS (
    SELECT 1
    FROM cms_documents AS story
    WHERE story.site_id = media.site_id
      AND story.entity_uid = 'story'
      AND story.status = 'published'
      AND story.deleted_at IS NULL
      AND (
        story.data->>'media' = media.id::text
        OR story.data->'media'->>'id' = media.id::text
      )
  )
  AND NOT EXISTS (
    SELECT 1
    FROM cms_documents AS other
    WHERE other.entity_uid <> 'story'
      AND other.deleted_at IS NULL
      AND other.data::text LIKE '%' || to_jsonb(media.id::text)::text || '%'
  );
