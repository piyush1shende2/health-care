// Break-glass operations that need shell access to the server (they are NOT reachable over HTTP).
//   NEW_ADMIN_PASSWORD='...' node server/cli.js admin-reset-password admin@example.org
//   node server/cli.js admin-reset-mfa admin@example.org      (lost authenticator device)
import { loadConfig } from "./config.js";
import { openDb } from "./db.js";
import { hashPassword } from "./lib/crypto.js";
import { checkPassword } from "./lib/validate.js";
import { audit, revokeAdminSessions } from "./services/core.js";

const [cmd, email] = process.argv.slice(2);
const config = loadConfig(), db = openDb(config.dbPath), app = { config, db };
const a = email && db.prepare("SELECT * FROM admin_accounts WHERE email=?").get(email.toLowerCase());
if (!a) { console.error("Usage: admin-reset-password|admin-reset-mfa <admin email> (account not found?)"); process.exit(1); }
if (cmd === "admin-reset-password") {
  const pw = process.env.NEW_ADMIN_PASSWORD; if (!pw) { console.error("Set NEW_ADMIN_PASSWORD"); process.exit(1); }
  checkPassword(pw, { email });
  db.prepare("UPDATE admin_accounts SET password_hash=?, password_changed_at=? WHERE id=?").run(hashPassword(pw), new Date().toISOString(), a.id);
  revokeAdminSessions(app, a.id, "CLI_PASSWORD_RESET");
  audit(app, { actorType: "SYSTEM", actorId: "CLI", action: "ADMIN_PASSWORD_RESET_CLI", targetType: "ADMIN", targetId: a.id });
  console.log("Password reset. All sessions revoked.");
} else if (cmd === "admin-reset-mfa") {
  db.prepare("UPDATE admin_accounts SET mfa_enabled=0, mfa_secret_enc=NULL WHERE id=?").run(a.id);
  revokeAdminSessions(app, a.id, "CLI_MFA_RESET");
  audit(app, { actorType: "SYSTEM", actorId: "CLI", action: "ADMIN_MFA_RESET_CLI", targetType: "ADMIN", targetId: a.id });
  console.log("MFA reset. The admin must enrol a new authenticator at next sign-in.");
} else { console.error("Unknown command"); process.exit(1); }
