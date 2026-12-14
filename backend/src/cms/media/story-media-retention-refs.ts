export const MEDIA_REFERENCE_PREDICATE = `(
  d.data @> jsonb_build_object('media', m.id::text)
  OR d.data @> jsonb_build_object('media', jsonb_build_object('id', m.id::text))
  OR d.data @> jsonb_build_object('media', jsonb_build_array(m.id::text))
  OR d.data @> jsonb_build_object('media', jsonb_build_array(jsonb_build_object('id', m.id::text)))
  OR d.data @> jsonb_build_object('media', m.url)
  OR d.data @> jsonb_build_object('media', jsonb_build_array(m.url))
  OR d.data @> jsonb_build_object('media', jsonb_build_object('url', m.url))
  OR d.data @> jsonb_build_object('media', jsonb_build_array(jsonb_build_object('url', m.url)))
  OR d.data @> jsonb_build_object('media', m.url)
  OR d.data @> jsonb_build_object('imageUrl', m.url)
  OR d.data @> jsonb_build_object('mediaUrl', m.url)
  OR substring(d.data->>'imageUrl' FROM '/media/([0-9a-f-]{36})/transform') = m.id::text
  OR substring(d.data->>'mediaUrl' FROM '/media/([0-9a-f-]{36})/transform') = m.id::text
  OR substring(d.data->'media'->>'url' FROM '/media/([0-9a-f-]{36})/transform') = m.id::text
  OR substring(d.data->'media'->0->>'url' FROM '/media/([0-9a-f-]{36})/transform') = m.id::text
  OR substring(d.data->'media'->0 #>> '{}' FROM '/media/([0-9a-f-]{36})/transform') = m.id::text
  OR substring(d.data->>'imageUrl' FROM '/api/v1/media/([^?#]+)') = m.storage_key
  OR substring(d.data->>'mediaUrl' FROM '/api/v1/media/([^?#]+)') = m.storage_key
  OR substring(d.data->'media'->>'url' FROM '/api/v1/media/([^?#]+)') = m.storage_key
  OR substring(d.data->'media'->0->>'url' FROM '/api/v1/media/([^?#]+)') = m.storage_key
  OR substring(d.data->'media'->0 #>> '{}' FROM '/api/v1/media/([^?#]+)') = m.storage_key
)`

export const STORY_MEDIA_ID_PREDICATE = `(
  d.data @> jsonb_build_object('media', m.id::text)
  OR d.data @> jsonb_build_object('media', jsonb_build_object('id', m.id::text))
  OR d.data @> jsonb_build_object('media', jsonb_build_array(m.id::text))
  OR d.data @> jsonb_build_object('media', jsonb_build_array(jsonb_build_object('id', m.id::text)))
)`

export const STORY_MEDIA_REFERENCE_VALUES = `
  SELECT d.data->>'media' AS value WHERE jsonb_typeof(d.data->'media') = 'string'
  UNION ALL SELECT d.data->'media'->>'id' WHERE jsonb_typeof(d.data->'media') = 'object'
  UNION ALL SELECT CASE WHEN jsonb_typeof(item.value) = 'string' THEN item.value #>> '{}'
                        ELSE item.value->>'id' END
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(d.data->'media') = 'array'
                                   THEN d.data->'media' ELSE '[]'::jsonb END) AS item(value)
  UNION ALL SELECT substring(item.value #>> '{}' FROM '/media/([0-9a-f-]{36})/transform')
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(d.data->'media') = 'array'
                                   THEN d.data->'media' ELSE '[]'::jsonb END) AS item(value)
    WHERE jsonb_typeof(item.value) = 'string'
  UNION ALL SELECT substring(item.value #>> '{}' FROM '/api/v1/media/([^?#]+)')
    FROM jsonb_array_elements(CASE WHEN jsonb_typeof(d.data->'media') = 'array'
                                   THEN d.data->'media' ELSE '[]'::jsonb END) AS item(value)
    WHERE jsonb_typeof(item.value) = 'string'
  UNION ALL SELECT substring(d.data->>'imageUrl' FROM '/media/([0-9a-f-]{36})/transform')
  UNION ALL SELECT substring(d.data->>'mediaUrl' FROM '/media/([0-9a-f-]{36})/transform')
  UNION ALL SELECT substring(d.data->'media'->>'url' FROM '/media/([0-9a-f-]{36})/transform')
  UNION ALL SELECT substring(d.data->'media'->0->>'url' FROM '/media/([0-9a-f-]{36})/transform')
  UNION ALL SELECT substring(d.data->>'imageUrl' FROM '/api/v1/media/([^?#]+)')
  UNION ALL SELECT substring(d.data->>'mediaUrl' FROM '/api/v1/media/([^?#]+)')
  UNION ALL SELECT substring(d.data->'media'->>'url' FROM '/api/v1/media/([^?#]+)')
  UNION ALL SELECT substring(d.data->'media'->0->>'url' FROM '/api/v1/media/([^?#]+)')
  UNION ALL SELECT substring(d.data->>'media' FROM '/media/([0-9a-f-]{36})/transform')
  UNION ALL SELECT substring(d.data->>'media' FROM '/api/v1/media/([^?#]+)')
`
