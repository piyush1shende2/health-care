-- Policy: exactly ONE administrator account may ever exist.
-- Enforced in the database itself, so no route, script or future code can create a second one.
CREATE TRIGGER IF NOT EXISTS single_admin_only
BEFORE INSERT ON admin_accounts
WHEN (SELECT COUNT(*) FROM admin_accounts) >= 1
BEGIN
  SELECT RAISE(ABORT, 'Only one administrator account is allowed');
END;