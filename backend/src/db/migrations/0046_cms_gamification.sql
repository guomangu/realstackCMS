CREATE TABLE cms_badges(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,slug text NOT NULL,name text NOT NULL,points integer NOT NULL,criteria jsonb NOT NULL DEFAULT '{}',created_at timestamptz NOT NULL DEFAULT now(),UNIQUE(site_id,slug));
CREATE TABLE cms_user_badges(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,badge_id uuid NOT NULL,user_email text NOT NULL,display_name text NOT NULL,awarded_at timestamptz NOT NULL DEFAULT now(),UNIQUE(badge_id,user_email));
CREATE INDEX cms_user_badges_site_email_idx ON cms_user_badges(site_id,user_email);
