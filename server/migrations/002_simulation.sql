ALTER TABLE email_verifications ADD COLUMN otp_hash TEXT;
ALTER TABLE email_verifications ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0;
ALTER TABLE identity_verifications ADD COLUMN simulated_confirmed_at TEXT;
