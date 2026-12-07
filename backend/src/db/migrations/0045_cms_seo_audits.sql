CREATE TABLE cms_seo_audits(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,path text NOT NULL,score integer NOT NULL,issues jsonb NOT NULL DEFAULT '[]',created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX cms_seo_audits_site_path_created_idx ON cms_seo_audits(site_id,path,created_at DESC);
