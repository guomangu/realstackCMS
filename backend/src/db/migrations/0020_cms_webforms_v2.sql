-- Phase 11 : évolutions webforms, nettoyage applicatif des dépendances.
ALTER TABLE cms_forms ADD COLUMN IF NOT EXISTS steps jsonb NOT NULL DEFAULT '[]'::jsonb;
ALTER TABLE cms_forms ADD COLUMN IF NOT EXISTS content_mapping jsonb;
ALTER TABLE cms_forms ADD COLUMN IF NOT EXISTS access_policy jsonb NOT NULL DEFAULT '{"submitRole":"public","editOwn":false}'::jsonb;
ALTER TABLE cms_forms ADD COLUMN IF NOT EXISTS moderation_enabled boolean NOT NULL DEFAULT false;
ALTER TABLE cms_forms ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS owner_user_id uuid;
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS edit_token_hash text;
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS moderation_status text NOT NULL DEFAULT 'published';
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS target_document_id uuid;
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS computed jsonb NOT NULL DEFAULT '{}'::jsonb;
ALTER TABLE cms_form_submissions ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();
