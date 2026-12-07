CREATE TABLE cms_analytics_events (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), site_id uuid NOT NULL, event_type text NOT NULL CHECK (event_type IN ('pageview','event')), event_name text, path text NOT NULL, referrer_host text, utm_source text, utm_medium text, utm_campaign text, device_type text, country text, session_hash text NOT NULL, meta jsonb NOT NULL DEFAULT '{}'::jsonb, created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX cms_analytics_events_site_created_idx ON cms_analytics_events(site_id, created_at);
CREATE INDEX cms_analytics_events_site_path_idx ON cms_analytics_events(site_id, path);
CREATE INDEX cms_analytics_events_site_event_name_idx ON cms_analytics_events(site_id, event_name);
