import { uuid, hashPassword, DUMMY_HASH } from "../lib/crypto.js";
import { tx } from "../db.js";
import { CATEGORIES, TEMPLATES, TEMPLATE_BY_SLUG, DESCRIPTIONS, slugify } from "../seed/roles.js";
import { checkPassword } from "../lib/validate.js";
import { audit } from "./core.js";

export const ADMIN_PERMISSIONS = ["users.read", "users.pii", "users.manage", "profiles.review", "profiles.restrict",
  "roles.manage", "documents.review", "audit.read", "security.read", "settings.manage", "admins.manage"];

export function seedRoles(app) {
  const { db } = app;
  if (db.prepare("SELECT COUNT(*) n FROM roles").get().n) return;
  tx(db, () => {
    const permId = {};
    const perm = (code) => permId[code] ??= (() => {
      const id = uuid(); db.prepare("INSERT INTO permissions (id,code,description) VALUES (?,?,?)").run(id, code, code.replace(/[._]/g, " ")); return id;
    })();
    const seen = new Set(); let sort = 0;
    CATEGORIES.forEach(([cslug, cname, icon, names], ci) => {
      const cid = uuid();
      db.prepare("INSERT INTO role_categories (id,slug,name,icon,sort) VALUES (?,?,?,?,?)").run(cid, cslug, cname, icon, ci);
      for (const name of names) {
        const slug = slugify(name); if (seen.has(slug)) continue; seen.add(slug);
        const t = TEMPLATES[TEMPLATE_BY_SLUG[slug] || "general"], rid = uuid();
        db.prepare(`INSERT INTO roles (id,slug,category_id,name,description,icon,requires_verification,onboarding_schema,required_documents,sort)
          VALUES (?,?,?,?,?,?,?,?,?,?)`).run(rid, slug, cid, name, DESCRIPTIONS[slug] || `${name} profile in ${cname}.`, icon, t.verify ? 1 : 0,
          JSON.stringify(t.fields), JSON.stringify(t.docs), sort++);
        for (const code of t.perms) db.prepare("INSERT OR IGNORE INTO role_permissions VALUES (?,?)").run(rid, perm(code));
      }
    });
  });
}

// The one Super Admin is created from deployment configuration, never from a public form and never from a hard-coded password.
export function bootstrapSuperAdmin(app) {
  const { db, config } = app;
  if (db.prepare("SELECT 1 FROM admin_accounts").get()) return "exists";   // single-admin policy: never create a second one
  if (!config.superAdminEmail || !config.superAdminPassword) return "not-configured";
  checkPassword(config.superAdminPassword, { email: config.superAdminEmail });
  const id = uuid();
  tx(db, () => {
    db.prepare("INSERT INTO admin_accounts (id,admin_code,email,name,password_hash,is_super,password_changed_at) VALUES (?,?,?,?,?,1,?)")
      .run(id, "HC-ADMIN-0001", config.superAdminEmail.toLowerCase(), "Super Admin", hashPassword(config.superAdminPassword), new Date().toISOString());
    audit(app, { actorType: "SYSTEM", action: "SUPER_ADMIN_BOOTSTRAPPED", targetType: "ADMIN", targetId: id });
  });
  return "created";
}
void DUMMY_HASH;