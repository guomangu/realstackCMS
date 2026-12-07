CREATE TABLE IF NOT EXISTS cms_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  site_id uuid NOT NULL REFERENCES cms_sites(id) ON DELETE RESTRICT,
  recipient_handle text NOT NULL,
  actor_handle text,
  kind text NOT NULL DEFAULT 'mention',
  entity_uid text,
  document_id text,
  excerpt text NOT NULL DEFAULT '',
  read_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS cms_notifications_recipient_idx ON cms_notifications (site_id, recipient_handle, created_at DESC);
