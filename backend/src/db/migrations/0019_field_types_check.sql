ALTER TABLE cms_fields DROP CONSTRAINT IF EXISTS cms_fields_field_type_check;
ALTER TABLE cms_fields ADD CONSTRAINT cms_fields_field_type_check CHECK (field_type IN (
  'string', 'text', 'richtext', 'number', 'integer', 'boolean',
  'date', 'datetime', 'email', 'url', 'slug', 'enum',
  'media', 'geo_point', 'relation', 'json', 'computed', 'component', 'blocks',
  'decimal', 'biginteger', 'time', 'password', 'color', 'taxonomy'
));
