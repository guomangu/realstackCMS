-- Reject ambiguous identities and reset tokens rather than selecting an arbitrary account.
CREATE UNIQUE INDEX IF NOT EXISTS cms_users_email_lower_idx ON cms_users (lower(email));
CREATE UNIQUE INDEX IF NOT EXISTS cms_users_reset_token_hash_idx ON cms_users (reset_token_hash)
  WHERE reset_token_hash IS NOT NULL;
