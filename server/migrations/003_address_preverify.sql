ALTER TABLE user_addresses ADD COLUMN locality TEXT;
ALTER TABLE user_addresses ADD COLUMN pincode TEXT;
ALTER TABLE user_addresses ADD COLUMN address_line TEXT;
ALTER TABLE user_addresses ADD COLUMN latitude REAL;
ALTER TABLE user_addresses ADD COLUMN longitude REAL;
-- One-time codes for contacts typed on the registration form, before the account exists.
CREATE TABLE IF NOT EXISTS preverify_codes (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL CHECK (kind IN ('MOBILE','EMAIL','AADHAAR')), value_hash TEXT NOT NULL,
  otp_hash TEXT NOT NULL, expires_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0, consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_preverify ON preverify_codes(kind, value_hash, created_at);
