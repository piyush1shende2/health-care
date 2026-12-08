import { uuid, verifyPassword } from "../lib/crypto.js";
import { tx, now } from "../db.js";
import { bad, created, forbidden, notFound, HttpError } from "../lib/http.js";
import { str, normDob, parseAddress } from "../lib/validate.js";
import { notify, secEvent, revokeUserSessions, requireUser } from "../services/core.js";
import { profileAccess } from "../services/permissions.js";
import { accountSummary } from "./auth.js";

const J = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
const hist = (app, aid, field, from, to, reason, actorType, actorId) =>
  app.db.prepare("INSERT INTO verification_status_history (id,assignment_id,field,from_value,to_value,reason,actor_type,actor_id) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), aid, field, from, to, reason ?? null, actorType, actorId ?? null);

export const roleView = (r) => ({ id: r.id, slug: r.slug, name: r.name, description: r.description, icon: r.icon, category: r.category_name, category_slug: r.category_slug,
  requires_verification: !!r.requires_verification, onboarding_schema: J(r.onboarding_schema, []), required_documents: J(r.required_documents, []), is_active: !!r.is_active });
const ROLE_SQL = "SELECT r.*, c.name category_name, c.slug category_slug FROM roles r JOIN role_categories c ON c.id=r.category_id";

export function profileView(app, userId, a) {
  const role = app.db.prepare(ROLE_SQL + " WHERE r.id=?").get(a.role_id);
  const acc = profileAccess(app, app.db.prepare("SELECT * FROM users WHERE id=?").get(userId), a.id);
  const docs = app.db.prepare("SELECT id,label,mime,size,uploaded_at FROM verification_documents WHERE assignment_id=? AND deleted_at IS NULL").all(a.id);
  return { id: a.id, role: roleView(role), status: a.status, verification_status: a.verification_status, data: J(a.data, {}),
    admin_note: a.admin_note, submitted_at: a.submitted_at, approved_at: a.approved_at, documents: docs,
    permissions: acc.allowed, denied_permissions: acc.denied, restricted_reason: acc.reason };
}
const myProfile = (app, user, id) => {
  const a = app.db.prepare("SELECT * FROM user_role_assignments WHERE id=? AND user_id=? AND deleted_at IS NULL").get(id, user.id);
  if (!a) throw notFound("Profile not found");   // same answer for "not yours" and "does not exist"
  return a;
};

export function addRoles(app, user, roleIds) {
  if (!Array.isArray(roleIds) || !roleIds.length || roleIds.length > 30) throw bad("Choose between 1 and 30 roles", "VALIDATION");
  const out = [];
  tx(app.db, () => {
    for (const rid of [...new Set(roleIds)]) {
      const role = app.db.prepare("SELECT * FROM roles WHERE id=? AND is_active=1").get(String(rid));
      if (!role) throw bad("One of the selected roles is not available", "ROLE_UNAVAILABLE");
      const ex = app.db.prepare("SELECT * FROM user_role_assignments WHERE user_id=? AND role_id=?").get(user.id, role.id);
      if (ex && !ex.deleted_at) { out.push(ex.id); continue; }            // idempotent: never a duplicate profile
      if (ex) {                                                          // re-adding a profile the user removed earlier
        if (["FROZEN", "SUSPENDED"].includes(ex.status)) throw forbidden("This profile is restricted and cannot be re-added", "PROFILE_RESTRICTED");
        app.db.prepare("UPDATE user_role_assignments SET deleted_at=NULL, status='DRAFT', verification_status='NOT_STARTED', updated_at=? WHERE id=?").run(now(), ex.id);
        out.push(ex.id); continue;
      }
      const id = uuid();
      app.db.prepare("INSERT INTO user_role_assignments (id,user_id,role_id) VALUES (?,?,?)").run(id, user.id, role.id);
      hist(app, id, "status", null, "DRAFT", "Role selected", "USER", user.id);
      out.push(id);
    }
  });
  return out;
}

export function profileRoutes(app, { add }) {
  const { db } = app;
  const auth = requireUser(app);

  // ---- Role catalogue (public; configured by admins)
  add("GET", "/api/v1/roles", (ctx) => {
    const q = (ctx.query.q || "").toLowerCase();
    const rows = db.prepare(ROLE_SQL + " WHERE r.is_active=1 ORDER BY c.sort, r.sort").all().filter((r) => !q || (r.name + " " + r.description + " " + r.category_name).toLowerCase().includes(q));
    const cats = db.prepare("SELECT slug,name,icon FROM role_categories ORDER BY sort").all();
    return { categories: cats.map((c) => ({ ...c, roles: rows.filter((r) => r.category_slug === c.slug).map(roleView) })).filter((c) => c.roles.length) };
  });
  add("GET", "/api/v1/roles/{id}", (ctx) => {
    const r = db.prepare(ROLE_SQL + " WHERE r.id=? AND r.is_active=1").get(ctx.params.id);
    if (!r) throw notFound("Role not found");
    return roleView(r);
  });

  // ---- Account
  add("GET", "/api/v1/users/me", auth, (ctx) => ({ user: accountSummary(app, ctx.user), active_profile_id: ctx.session.active_profile_id }));
  add("PATCH", "/api/v1/users/me", auth, (ctx) => {
    const b = ctx.body;
    tx(db, () => {
      if (b.full_name !== undefined) db.prepare("UPDATE users SET full_name=?, updated_at=? WHERE id=?").run(str(b.full_name, "Full name", { min: 2, max: 120 }), now(), ctx.user.id);
      if (b.dob !== undefined) db.prepare("UPDATE users SET dob=?, updated_at=? WHERE id=?").run(normDob(b.dob), now(), ctx.user.id);
      if (b.preferred_language !== undefined) db.prepare("UPDATE user_profiles SET preferred_language=?, updated_at=? WHERE user_id=?").run(str(b.preferred_language, "Language", { optional: true, max: 40 }), now(), ctx.user.id);
      if (b.address) {
        const a = parseAddress(b.address);
        db.prepare("UPDATE user_addresses SET country=?, state=?, district=?, city_village=?, locality=?, pincode=?, address_line=?, latitude=?, longitude=? WHERE user_id=? AND is_primary=1")
          .run(a.country, a.state, a.district, a.city_village, a.locality, a.pincode, a.address_line, a.latitude, a.longitude, ctx.user.id);
      }
    });
    return { user: accountSummary(app, db.prepare("SELECT * FROM users WHERE id=?").get(ctx.user.id)) };
  });
  add("POST", "/api/v1/users/me/deactivate", auth, (ctx) => {
    const cred = db.prepare("SELECT password_hash FROM user_credentials WHERE user_id=?").get(ctx.user.id);
    if (!verifyPassword(String(ctx.body.password || ""), cred.password_hash)) throw new HttpError(401, "BAD_PASSWORD", "Password is incorrect");
    tx(db, () => {
      db.prepare("UPDATE users SET account_status='DEACTIVATED', status_reason='Deactivated by user', updated_at=? WHERE id=?").run(now(), ctx.user.id);
      db.prepare("INSERT INTO account_status_history (id,user_id,from_status,to_status,reason,actor_type,actor_id) VALUES (?,?,?,?,?,?,?)").run(uuid(), ctx.user.id, ctx.user.account_status, "DEACTIVATED", "Deactivated by user", "USER", ctx.user.id);
      revokeUserSessions(app, ctx.user.id, "DEACTIVATED");
    });
    return { ok: true };
  });
  add("POST", "/api/v1/users/me/password", auth, async (ctx) => {
    const { setPassword } = await import("./auth.js");
    const { checkPassword } = await import("../lib/validate.js");
    const cred = db.prepare("SELECT password_hash FROM user_credentials WHERE user_id=?").get(ctx.user.id);
    if (!verifyPassword(String(ctx.body.current_password || ""), cred.password_hash)) throw new HttpError(401, "BAD_PASSWORD", "Current password is incorrect");
    if (ctx.body.new_password !== ctx.body.confirm_password) throw bad("Passwords do not match", "VALIDATION");
    checkPassword(ctx.body.new_password, { name: ctx.user.full_name });
    tx(db, () => { setPassword(app, ctx.user.id, ctx.body.new_password); revokeUserSessions(app, ctx.user.id, "PASSWORD_CHANGED", ctx.session.id);
      secEvent(app, "USER", ctx.user.id, "PASSWORD_CHANGED", null, ctx.ip); notify(app, ctx.user.id, "SECURITY", "Your password was changed", "Other devices were signed out."); });
    return { ok: true };
  });
  add("GET", "/api/v1/users/me/sessions", auth, (ctx) => ({ sessions: db.prepare(
    "SELECT id,ip,user_agent,created_at,last_seen_at FROM user_sessions WHERE user_id=? AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC").all(ctx.user.id, now()).map((s) => ({ ...s, current: s.id === ctx.session.id })) }));
  add("POST", "/api/v1/users/me/sessions/revoke-others", auth, (ctx) => { revokeUserSessions(app, ctx.user.id, "USER_REVOKED_OTHERS", ctx.session.id); return { ok: true }; });
  add("GET", "/api/v1/users/me/login-activity", auth, (ctx) => ({ events: db.prepare(
    "SELECT event,ip,created_at FROM security_events WHERE subject_type='USER' AND subject_id=? ORDER BY created_at DESC LIMIT 50").all(ctx.user.id) }));
  add("GET", "/api/v1/users/me/notifications", auth, (ctx) => ({ notifications: db.prepare("SELECT id,type,title,body,read_at,created_at FROM notifications WHERE user_id=? ORDER BY created_at DESC LIMIT 100").all(ctx.user.id) }));
  add("POST", "/api/v1/users/me/notifications/{id}/read", auth, (ctx) => { db.prepare("UPDATE notifications SET read_at=? WHERE id=? AND user_id=?").run(now(), ctx.params.id, ctx.user.id); return { ok: true }; });
  add("POST", "/api/v1/users/me/appeals", auth, (ctx) => {
    const message = str(ctx.body.message, "Message", { min: 10, max: 2000 });
    let aid = null; if (ctx.body.profile_id) aid = myProfile(app, ctx.user, ctx.body.profile_id).id;
    db.prepare("INSERT INTO appeals (id,user_id,assignment_id,message) VALUES (?,?,?,?)").run(uuid(), ctx.user.id, aid, message);
    return created({ ok: true });
  });

  // ---- Roles chosen by the person
  add("POST", "/api/v1/users/me/roles", auth, (ctx) => {
    const ids = addRoles(app, ctx.user, ctx.body.role_ids);
    return created({ profiles: ids.map((id) => profileView(app, ctx.user.id, db.prepare("SELECT * FROM user_role_assignments WHERE id=?").get(id))) });
  });
  add("DELETE", "/api/v1/users/me/roles/{id}", auth, (ctx) => {
    const a = myProfile(app, ctx.user, ctx.params.id);
    if (["FROZEN", "SUSPENDED"].includes(a.status)) throw forbidden("A restricted profile cannot be removed", "PROFILE_RESTRICTED");
    db.prepare("UPDATE user_role_assignments SET deleted_at=?, updated_at=? WHERE id=?").run(now(), now(), a.id);
    if (ctx.session.active_profile_id === a.id) db.prepare("UPDATE user_sessions SET active_profile_id=NULL WHERE id=?").run(ctx.session.id);
    return { ok: true };
  });

  // ---- Profiles (one per role, all under the same account)
  add("GET", "/api/v1/users/me/profiles", auth, (ctx) => ({
    active_profile_id: ctx.session.active_profile_id,
    profiles: db.prepare("SELECT * FROM user_role_assignments WHERE user_id=? AND deleted_at IS NULL ORDER BY created_at").all(ctx.user.id).map((a) => profileView(app, ctx.user.id, a)) }));
  add("POST", "/api/v1/users/me/profiles", auth, (ctx) => {
    const [id] = addRoles(app, ctx.user, [ctx.body.role_id]);
    return created(profileView(app, ctx.user.id, db.prepare("SELECT * FROM user_role_assignments WHERE id=?").get(id)));
  });
  add("PATCH", "/api/v1/users/me/profiles/{id}", auth, (ctx) => {
    const a = myProfile(app, ctx.user, ctx.params.id);
    const role = db.prepare("SELECT * FROM roles WHERE id=?").get(a.role_id);
    const editable = ["DRAFT", "REJECTED"].includes(a.status) || (a.status === "APPROVED" && !role.requires_verification);
    if (!editable) throw new HttpError(409, "NOT_EDITABLE", "This profile cannot be edited in its current state");
    const schema = J(role.onboarding_schema, []), cur = J(a.data, {}), next = { ...cur };
    for (const f of schema) {
      if (!(f.key in (ctx.body.data || {}))) continue;
      const v = ctx.body.data[f.key];
      if (f.type === "checkbox") next[f.key] = v === true;
      else if (f.type === "number") { if (v === "" || v === null) delete next[f.key]; else { const n = Number(v); if (!Number.isFinite(n) || n < 0 || n > 100000) throw bad(`${f.label} must be a number`, "VALIDATION"); next[f.key] = n; } }
      else if (f.type === "select") { if (v && !f.options.includes(v)) throw bad(`${f.label}: choose one of the listed options`, "VALIDATION"); next[f.key] = v || ""; }
      else next[f.key] = str(v, f.label, { optional: true, max: 1000 }) ?? "";
    }
    db.prepare("UPDATE user_role_assignments SET data=?, updated_at=? WHERE id=?").run(JSON.stringify(next), now(), a.id);
    return profileView(app, ctx.user.id, db.prepare("SELECT * FROM user_role_assignments WHERE id=?").get(a.id));
  });
  add("POST", "/api/v1/users/me/profiles/{id}/submit", auth, (ctx) => {
    const a = myProfile(app, ctx.user, ctx.params.id);
    if (!["DRAFT", "REJECTED"].includes(a.status)) throw new HttpError(409, "NOT_SUBMITTABLE", "This profile has already been submitted");
    const role = db.prepare("SELECT * FROM roles WHERE id=?").get(a.role_id), data = J(a.data, {});
    const missing = J(role.onboarding_schema, []).filter((f) => f.required && (f.type === "checkbox" ? data[f.key] !== true : data[f.key] === undefined || data[f.key] === "")).map((f) => f.label);
    const have = new Set(db.prepare("SELECT label FROM verification_documents WHERE assignment_id=? AND deleted_at IS NULL").all(a.id).map((d) => d.label));
    const missingDocs = J(role.required_documents, []).filter((l) => !have.has(l));
    if (missing.length || missingDocs.length) throw bad("Some required information is missing", "INCOMPLETE", { missing_fields: missing, missing_documents: missingDocs });
    const needs = !!role.requires_verification, to = needs ? "PENDING_VERIFICATION" : "APPROVED", ver = needs ? "PENDING" : "NOT_STARTED";
    tx(db, () => {
      db.prepare("UPDATE user_role_assignments SET status=?, verification_status=?, submitted_at=?, approved_at=?, admin_note=NULL, updated_at=? WHERE id=?").run(to, ver, now(), needs ? null : now(), now(), a.id);
      hist(app, a.id, "status", a.status, to, needs ? "Submitted for verification" : "Submitted (no verification required)", "USER", ctx.user.id);
      if (needs) { db.prepare("INSERT INTO verification_requests (id,assignment_id,user_id) VALUES (?,?,?)").run(uuid(), a.id, ctx.user.id); hist(app, a.id, "verification_status", a.verification_status, "PENDING", null, "USER", ctx.user.id); }
      notify(app, ctx.user.id, "PROFILE", `${role.name} profile ${needs ? "submitted for review" : "is ready"}`,
        needs ? "An administrator will review it. Restricted features unlock after approval." : "You can switch to this profile now.");
    });
    return profileView(app, ctx.user.id, db.prepare("SELECT * FROM user_role_assignments WHERE id=?").get(a.id));
  });
  add("POST", "/api/v1/users/me/profiles/{id}/switch", auth, (ctx) => {
    const a = myProfile(app, ctx.user, ctx.params.id);
    if (a.status !== "APPROVED") throw forbidden(`This profile is ${a.status.toLowerCase().replace("_", " ")} and cannot be used yet`, "PROFILE_" + a.status);
    db.prepare("UPDATE user_sessions SET active_profile_id=? WHERE id=?").run(a.id, ctx.session.id);
    secEvent(app, "USER", ctx.user.id, "PROFILE_SWITCHED", { profile: a.id }, ctx.ip);
    return { active_profile_id: a.id, profile: profileView(app, ctx.user.id, a) };
  });

  // ---- Generic guarded action used to prove (and let modules reuse) profile-level enforcement.
  add("POST", "/api/v1/profiles/{id}/actions/{permission}", auth, (ctx) => {
    const r = profileAccess(app, ctx.user, ctx.params.id, ctx.params.permission);
    if (!r.found) throw notFound("Profile not found");
    if (!r.can) throw forbidden(r.reason ? `This profile cannot do that right now (${r.reason.toLowerCase().replace(/_/g, " ")})` : "This profile does not have that permission", r.reason || "PERMISSION_DENIED");
    return { allowed: true, profile: r.assignment.role_slug, permission: ctx.params.permission };
  });
}
