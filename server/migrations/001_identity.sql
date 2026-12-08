-- Healthcare Connect: central identity, roles, verification, admin, security.
-- All ids are UUID text. Audit/history tables are append-only (enforced by triggers at the bottom).

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  seq INTEGER NOT NULL UNIQUE,
  account_no TEXT NOT NULL UNIQUE,
  full_name TEXT NOT NULL,
  dob TEXT,
  account_status TEXT NOT NULL DEFAULT 'ACTIVE'
    CHECK (account_status IN ('ACTIVE','SUSPENDED','FROZEN','DEACTIVATED','PENDING_REVIEW')),
  status_reason TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS user_credentials (
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  password_hash TEXT NOT NULL,
  password_changed_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS password_history (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  password_hash TEXT NOT NULL, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS user_profiles (          -- personal details shared by all roles (one row per person)
  user_id TEXT PRIMARY KEY REFERENCES users(id),
  preferred_language TEXT, consent_privacy_at TEXT, consent_version TEXT,
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS user_contacts (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  kind TEXT NOT NULL CHECK (kind IN ('MOBILE','EMAIL')),
  value TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'NOT_VERIFIED' CHECK (status IN ('NOT_VERIFIED','OTP_SENT','VERIFIED','FAILED')),
  verified_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (kind, value), UNIQUE (user_id, kind)
);
CREATE TABLE IF NOT EXISTS user_addresses (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  country TEXT, state TEXT, district TEXT, city_village TEXT, is_primary INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS user_sessions (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  active_profile_id TEXT, device_id TEXT, ip TEXT, user_agent TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  last_seen_at TEXT, expires_at TEXT NOT NULL, revoked_at TEXT, revoke_reason TEXT
);
CREATE TABLE IF NOT EXISTS user_devices (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), device_hash TEXT NOT NULL, label TEXT,
  first_seen_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), last_seen_at TEXT,
  UNIQUE (user_id, device_hash)
);
CREATE TABLE IF NOT EXISTS refresh_tokens (
  id TEXT PRIMARY KEY, subject_type TEXT NOT NULL CHECK (subject_type IN ('USER','ADMIN')),
  session_id TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL, used_at TEXT, revoked_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS account_status_history (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id),
  from_status TEXT, to_status TEXT NOT NULL, reason TEXT, actor_type TEXT NOT NULL, actor_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Roles & permissions (configurable from the admin panel)
CREATE TABLE IF NOT EXISTS role_categories (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, name TEXT NOT NULL, icon TEXT, sort INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS roles (
  id TEXT PRIMARY KEY, slug TEXT NOT NULL UNIQUE, category_id TEXT NOT NULL REFERENCES role_categories(id),
  name TEXT NOT NULL, description TEXT, icon TEXT,
  requires_verification INTEGER NOT NULL DEFAULT 0,
  onboarding_schema TEXT NOT NULL DEFAULT '[]',     -- JSON array of {key,label,type,required,options}
  required_documents TEXT NOT NULL DEFAULT '[]',    -- JSON array of document labels
  dashboard_config TEXT NOT NULL DEFAULT '{}',
  is_active INTEGER NOT NULL DEFAULT 1, sort INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS permissions (id TEXT PRIMARY KEY, code TEXT NOT NULL UNIQUE, description TEXT);
CREATE TABLE IF NOT EXISTS role_permissions (
  role_id TEXT NOT NULL REFERENCES roles(id), permission_id TEXT NOT NULL REFERENCES permissions(id),
  PRIMARY KEY (role_id, permission_id)
);
-- One row per (person, role): this is the role "profile". Status gates what the profile may do.
CREATE TABLE IF NOT EXISTS user_role_assignments (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), role_id TEXT NOT NULL REFERENCES roles(id),
  status TEXT NOT NULL DEFAULT 'DRAFT'
    CHECK (status IN ('DRAFT','SUBMITTED','PENDING_VERIFICATION','APPROVED','REJECTED','SUSPENDED','FROZEN','EXPIRED')),
  verification_status TEXT NOT NULL DEFAULT 'NOT_STARTED'
    CHECK (verification_status IN ('NOT_STARTED','PENDING','UNDER_REVIEW','VERIFIED','FAILED','EXPIRED')),
  data TEXT NOT NULL DEFAULT '{}',
  admin_note TEXT, status_before_restriction TEXT,
  submitted_at TEXT, approved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  deleted_at TEXT,
  UNIQUE (user_id, role_id)
);
CREATE INDEX IF NOT EXISTS idx_ura_user ON user_role_assignments(user_id);
CREATE INDEX IF NOT EXISTS idx_ura_status ON user_role_assignments(status);
CREATE TABLE IF NOT EXISTS profile_permissions (     -- per-profile DENY overrides set by admins
  id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES user_role_assignments(id),
  permission_code TEXT NOT NULL, effect TEXT NOT NULL DEFAULT 'DENY', reason TEXT, admin_id TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), revoked_at TEXT
);
CREATE TABLE IF NOT EXISTS organisations (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, registration_no TEXT, status TEXT NOT NULL DEFAULT 'PENDING_REVIEW',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS organisation_memberships (  -- future: organisation accounts and employee roles
  id TEXT PRIMARY KEY, organisation_id TEXT NOT NULL REFERENCES organisations(id),
  user_id TEXT NOT NULL REFERENCES users(id), assignment_id TEXT REFERENCES user_role_assignments(id),
  org_role TEXT NOT NULL DEFAULT 'MEMBER', status TEXT NOT NULL DEFAULT 'PENDING',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  UNIQUE (organisation_id, user_id)
);

-- Verification
CREATE TABLE IF NOT EXISTS verification_requests (
  id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES user_role_assignments(id),
  user_id TEXT NOT NULL REFERENCES users(id),
  status TEXT NOT NULL DEFAULT 'PENDING', submitted_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  reviewed_by TEXT, reviewed_at TEXT, decision_reason TEXT
);
CREATE TABLE IF NOT EXISTS mobile_verifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), mobile TEXT NOT NULL,
  otp_hash TEXT NOT NULL, expires_at TEXT NOT NULL, attempts INTEGER NOT NULL DEFAULT 0,
  consumed_at TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS email_verifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), email TEXT NOT NULL,
  token_hash TEXT NOT NULL UNIQUE, expires_at TEXT NOT NULL, consumed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS identity_verifications (   -- sensitive: kept apart from ordinary profile data
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL UNIQUE REFERENCES users(id), doc_type TEXT NOT NULL DEFAULT 'AADHAAR',
  encrypted_value BLOB, last4 TEXT,
  status TEXT NOT NULL DEFAULT 'NOT_PROVIDED'
    CHECK (status IN ('NOT_PROVIDED','FORMAT_ACCEPTED','VERIFICATION_PENDING','VERIFIED_BY_AUTHORISED_PROCESS','VERIFICATION_FAILED')),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS verification_documents (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), assignment_id TEXT REFERENCES user_role_assignments(id),
  label TEXT NOT NULL, original_name TEXT, mime TEXT NOT NULL, size INTEGER NOT NULL,
  storage_key TEXT NOT NULL UNIQUE, sha256 TEXT NOT NULL,
  uploaded_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), deleted_at TEXT
);
CREATE TABLE IF NOT EXISTS verification_status_history (
  id TEXT PRIMARY KEY, assignment_id TEXT NOT NULL REFERENCES user_role_assignments(id),
  field TEXT NOT NULL, from_value TEXT, to_value TEXT NOT NULL, reason TEXT,
  actor_type TEXT NOT NULL, actor_id TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Admin
CREATE TABLE IF NOT EXISTS admin_accounts (
  id TEXT PRIMARY KEY, admin_code TEXT NOT NULL UNIQUE, email TEXT NOT NULL UNIQUE, name TEXT,
  password_hash TEXT NOT NULL, is_super INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'ACTIVE' CHECK (status IN ('ACTIVE','DISABLED')),
  mfa_secret_enc BLOB, mfa_enabled INTEGER NOT NULL DEFAULT 0, password_changed_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_super_admin ON admin_accounts(is_super) WHERE is_super=1;
CREATE TABLE IF NOT EXISTS admin_permissions (
  admin_id TEXT NOT NULL REFERENCES admin_accounts(id), permission TEXT NOT NULL, PRIMARY KEY (admin_id, permission)
);
CREATE TABLE IF NOT EXISTS admin_sessions (
  id TEXT PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES admin_accounts(id), ip TEXT, user_agent TEXT,
  mfa_passed INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), last_seen_at TEXT,
  expires_at TEXT NOT NULL, revoked_at TEXT, revoke_reason TEXT
);
CREATE TABLE IF NOT EXISTS admin_actions (
  id TEXT PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES admin_accounts(id), action TEXT NOT NULL,
  target_type TEXT NOT NULL, target_id TEXT NOT NULL, reason TEXT,
  previous_status TEXT, new_status TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS admin_audit_logs (          -- append-only, hash-chained
  seq INTEGER PRIMARY KEY AUTOINCREMENT, id TEXT NOT NULL UNIQUE,
  actor_type TEXT NOT NULL, actor_id TEXT, action TEXT NOT NULL, target_type TEXT, target_id TEXT,
  reason TEXT, previous_status TEXT, new_status TEXT, detail TEXT, ip TEXT,
  created_at TEXT NOT NULL, prev_hash TEXT NOT NULL, hash TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS admin_invitations (
  id TEXT PRIMARY KEY, email TEXT NOT NULL, permissions TEXT NOT NULL, token_hash TEXT NOT NULL UNIQUE,
  invited_by TEXT NOT NULL REFERENCES admin_accounts(id), expires_at TEXT NOT NULL, accepted_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS admin_recovery_requests (
  id TEXT PRIMARY KEY, admin_id TEXT NOT NULL REFERENCES admin_accounts(id), token_hash TEXT NOT NULL UNIQUE,
  expires_at TEXT NOT NULL, used_at TEXT, attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Security
CREATE TABLE IF NOT EXISTS password_reset_tokens (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), channel TEXT NOT NULL CHECK (channel IN ('EMAIL','MOBILE')),
  token_hash TEXT NOT NULL, expires_at TEXT NOT NULL, used_at TEXT, attempts INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE INDEX IF NOT EXISTS idx_prt_hash ON password_reset_tokens(token_hash);
CREATE TABLE IF NOT EXISTS login_attempts (
  id TEXT PRIMARY KEY, kind TEXT NOT NULL, identifier_hash TEXT NOT NULL, ip TEXT, success INTEGER NOT NULL,
  created_at INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_la ON login_attempts(kind, identifier_hash, created_at);
CREATE TABLE IF NOT EXISTS security_events (
  id TEXT PRIMARY KEY, subject_type TEXT NOT NULL, subject_id TEXT, event TEXT NOT NULL, detail TEXT, ip TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS account_recovery_events (
  id TEXT PRIMARY KEY, subject_type TEXT NOT NULL, subject_id TEXT, stage TEXT NOT NULL, channel TEXT, ip TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Support tables
CREATE TABLE IF NOT EXISTS notifications (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), type TEXT NOT NULL, title TEXT NOT NULL, body TEXT,
  read_at TEXT, created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS appeals (
  id TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id), assignment_id TEXT REFERENCES user_role_assignments(id),
  message TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'OPEN', resolution TEXT, resolved_by TEXT, resolved_at TEXT,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
-- DEVELOPMENT ONLY: stands in for SMS/email delivery. Never populated when devDelivery is off.
CREATE TABLE IF NOT EXISTS dev_outbox (
  id TEXT PRIMARY KEY, channel TEXT NOT NULL, recipient TEXT NOT NULL, subject TEXT, body TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);

-- Immutability
CREATE TRIGGER IF NOT EXISTS audit_no_update BEFORE UPDATE ON admin_audit_logs BEGIN SELECT RAISE(ABORT,'audit log is immutable'); END;
CREATE TRIGGER IF NOT EXISTS audit_no_delete BEFORE DELETE ON admin_audit_logs BEGIN SELECT RAISE(ABORT,'audit log is immutable'); END;
CREATE TRIGGER IF NOT EXISTS ash_no_update BEFORE UPDATE ON account_status_history BEGIN SELECT RAISE(ABORT,'history is immutable'); END;
CREATE TRIGGER IF NOT EXISTS ash_no_delete BEFORE DELETE ON account_status_history BEGIN SELECT RAISE(ABORT,'history is immutable'); END;
CREATE TRIGGER IF NOT EXISTS vsh_no_update BEFORE UPDATE ON verification_status_history BEGIN SELECT RAISE(ABORT,'history is immutable'); END;
CREATE TRIGGER IF NOT EXISTS vsh_no_delete BEFORE DELETE ON verification_status_history BEGIN SELECT RAISE(ABORT,'history is immutable'); END;
