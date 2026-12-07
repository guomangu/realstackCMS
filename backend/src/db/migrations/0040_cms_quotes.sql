CREATE TABLE cms_quotes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),site_id uuid NOT NULL,quote_number text NOT NULL,customer_email text NOT NULL,items jsonb NOT NULL DEFAULT '[]',total_cents integer NOT NULL,status text NOT NULL DEFAULT 'draft' CHECK(status IN('draft','sent','accepted','rejected')),accept_token text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE UNIQUE INDEX cms_quotes_site_number_uq ON cms_quotes(site_id,quote_number);
CREATE UNIQUE INDEX cms_quotes_accept_token_uq ON cms_quotes(accept_token);
