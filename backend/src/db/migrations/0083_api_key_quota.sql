ALTER TABLE cms_api_keys ADD COLUMN quota_per_minute integer CHECK (quota_per_minute IS NULL OR quota_per_minute > 0);
