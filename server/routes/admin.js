import { uuid, hashPassword, verifyPassword, DUMMY_HASH, randomToken, sha256, hmac, safeEqual, encrypt, decrypt, newTotpSecret, verifyTotp, signToken, verifyToken } from "../lib/crypto.js";
import { tx, now } from "../db.js";
import { bad, created, forbidden, notFound, unauthorized, HttpError } from "../lib/http.js";
import { str, normEmail, normMobile, normDob, checkPassword, parseAddress } from "../lib/validate.js";
import { audit, verifyAuditChain, notify, secEvent, deliver, startSession, issueTokens, rotateRefresh, revokeAdminSessions, revokeUserSessions, requireAdmin, checkLockout, recordAttempt } from "../services/core.js";
import { ADMIN_PERMISSIONS } from "../services/seed.js";
import { readDoc } from "./verify.js";
import { profileView, roleView } from "./profiles.js";

const J = (s, d) => { try { return JSON.parse(s); } catch { return d; } };
const isoIn = (ms) => new Date(Date.now() + ms).toISOString();
const maskMobile = (v) => v && v.slice(0, 3) + "XXXXXX" + v.slice(-4);
const maskEmail = (v) => v && v.replace(/^(.).*(@.*)$/, "$1***$2");
const reasonOf = (b) => str(b.reason, "Reason", { min: 5, max: 1000 });

export function adminRoutes(app, { add }) {
  const { db, config } = app;
  const P = (perm) => requireAdmin(app, perm);
  const pii = (ctx) => ctx.adminPerms.includes("*") || ctx.adminPerms.includes("users.pii");
  const enrollTok = (adminId) => signToken({ sub: adminId, aud: "admin-enroll", exp: Date.now() + 10 * 60e3 }, config.jwtSecret);
  const adminSummary = (a) => ({ id: a.id, admin_code: a.admin_code, email: a.email, name: a.name, is_super: !!a.is_super, mfa_enabled: !!a.mfa_enabled });

  // ================= Authentication (separate from user auth; MFA is mandatory) =================
  add("POST", "/api/v1/admin/auth/login", (ctx) => {
    ctx.limiter("admin-login-ip", ctx.ip, 20, 15 * 60e3);
    const email = normEmail(ctx.body.identifier ?? ctx.body.email, false);
    const h = checkLockout(app, "ADMIN", email);
    const a = db.prepare("SELECT * FROM admin_accounts WHERE (email=? OR admin_code=?) AND status='ACTIVE'").get(email, String(ctx.body.identifier || "").toUpperCase());
    const ok = verifyPassword(String(ctx.body.password || ""), a?.password_hash || DUMMY_HASH) && !!a;
    if (!ok) { recordAttempt(app, "ADMIN", h, ctx.ip, false); secEvent(app, "ADMIN", a?.id, "ADMIN_LOGIN_FAILED", null, ctx.ip); throw unauthorized("Incorrect credentials"); }
    if (!a.mfa_enabled && config.mfaRequired) return { mfa_enrollment_required: true, enrollment_token: enrollTok(a.id) };
    if (!a.mfa_enabled) {                         // simulation mode: email + password is enough
      recordAttempt(app, "ADMIN", h, ctx.ip, true);
      audit(app, { actorType: "ADMIN", actorId: a.id, action: "ADMIN_LOGIN", detail: { mfa: false }, ip: ctx.ip });
      return { admin: adminSummary(a), ...startSession(app, ctx, { subject: "ADMIN", adminId: a.id }) };
    }
    const code = String(ctx.body.mfa_code || "");
    if (!code) return { mfa_required: true };
    if (!verifyTotp(decrypt(config.dataKey, a.mfa_secret_enc).toString(), code)) { recordAttempt(app, "ADMIN", h, ctx.ip, false); secEvent(app, "ADMIN", a.id, "ADMIN_MFA_FAILED", null, ctx.ip); throw unauthorized("Incorrect verification code"); }
    recordAttempt(app, "ADMIN", h, ctx.ip, true);
    audit(app, { actorType: "ADMIN", actorId: a.id, action: "ADMIN_LOGIN", ip: ctx.ip });
    return { admin: adminSummary(a), ...startSession(app, ctx, { subject: "ADMIN", adminId: a.id }) };
  });
  const enrolling = (ctx) => {
    const p = verifyToken(ctx.body.enrollment_token, config.jwtSecret);
    if (!p || p.aud !== "admin-enroll") throw unauthorized("Enrollment expired. Sign in again.");
    const a = db.prepare("SELECT * FROM admin_accounts WHERE id=? AND status='ACTIVE'").get(p.sub);
    if (!a || a.mfa_enabled) throw unauthorized("Enrollment not available");
    return a;
  };
  add("POST", "/api/v1/admin/auth/mfa/setup", (ctx) => {
    const a = enrolling(ctx), secret = newTotpSecret();
    db.prepare("UPDATE admin_accounts SET mfa_secret_enc=? WHERE id=?").run(encrypt(config.dataKey, Buffer.from(secret)), a.id);
    return { secret, otpauth_uri: `otpauth://totp/Healthcare%20Connect:${encodeURIComponent(a.email)}?secret=${secret}&issuer=Healthcare%20Connect` };
  });
  add("POST", "/api/v1/admin/auth/mfa/enable", (ctx) => {
    ctx.limiter("admin-mfa-enable", ctx.ip, 10, 15 * 60e3);
    const a = enrolling(ctx);
    if (!a.mfa_secret_enc || !verifyTotp(decrypt(config.dataKey, a.mfa_secret_enc).toString(), String(ctx.body.code || ""))) throw bad("Incorrect verification code", "MFA_INVALID");
    db.prepare("UPDATE admin_accounts SET mfa_enabled=1 WHERE id=?").run(a.id);
    audit(app, { actorType: "ADMIN", actorId: a.id, action: "ADMIN_MFA_ENABLED", ip: ctx.ip });
    return { admin: adminSummary({ ...a, mfa_enabled: 1 }), ...startSession(app, ctx, { subject: "ADMIN", adminId: a.id }) };
  });
  add("POST", "/api/v1/admin/auth/refresh", (ctx) => {
    const { session, subId } = rotateRefresh(app, ctx, "ADMIN");
    return issueTokens(app, ctx, "ADMIN", session.id, subId);
  });
  add("POST", "/api/v1/admin/auth/logout", P(), (ctx) => {
    db.prepare("UPDATE admin_sessions SET revoked_at=?, revoke_reason='LOGOUT' WHERE id=?").run(now(), ctx.adminSession.id);
    return { ok: true };
  });
  add("POST", "/api/v1/admin/auth/logout-all", P(), (ctx) => { revokeAdminSessions(app, ctx.admin.id, "LOGOUT_ALL"); audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: "ADMIN_LOGOUT_ALL", ip: ctx.ip }); return { ok: true }; });
  add("GET", "/api/v1/admin/auth/sessions", P(), (ctx) => ({ sessions: db.prepare(
    "SELECT id,ip,user_agent,created_at,last_seen_at FROM admin_sessions WHERE admin_id=? AND revoked_at IS NULL AND expires_at>? ORDER BY created_at DESC").all(ctx.admin.id, now()).map((s) => ({ ...s, current: s.id === ctx.adminSession.id })) }));
  add("DELETE", "/api/v1/admin/auth/sessions/{id}", P(), (ctx) => {
    db.prepare("UPDATE admin_sessions SET revoked_at=?, revoke_reason='REVOKED_BY_ADMIN' WHERE id=? AND admin_id=?").run(now(), ctx.params.id, ctx.admin.id); return { ok: true };
  });
  add("GET", "/api/v1/admin/me", P(), (ctx) => ({ admin: adminSummary(ctx.admin), permissions: ctx.adminPerms }));

  // Recovery: emailed single-use token + current MFA code. Never reachable by an ordinary user or via user permissions.
  add("POST", "/api/v1/admin/auth/forgot-password", (ctx) => {
    ctx.limiter("admin-forgot-ip", ctx.ip, 5, 3600e3);
    const email = (() => { try { return normEmail(ctx.body.email, false); } catch { return null; } })();
    const generic = { ok: true, message: "If this is a registered administrator email, recovery instructions were sent." };
    if (!email) return generic;
    ctx.limiter("admin-forgot-id", email, 3, 3600e3);
    const a = db.prepare("SELECT * FROM admin_accounts WHERE email=? AND status='ACTIVE'").get(email);
    if (!a) return generic;
    const token = randomToken(32);
    db.prepare("INSERT INTO admin_recovery_requests (id,admin_id,token_hash,expires_at) VALUES (?,?,?,?)").run(uuid(), a.id, sha256(token), isoIn(10 * 60e3));
    audit(app, { actorType: "ADMIN", actorId: a.id, action: "ADMIN_RECOVERY_REQUESTED", ip: ctx.ip });
    const d = deliver(app, { channel: "EMAIL", to: a.email, subject: "Administrator password recovery", body: `Recovery link (10 min): ${config.appUrl}/admin/reset-password?token=${token}` });
    return d.dev ? { ...generic, dev_only: { token } } : generic;
  });
  add("POST", "/api/v1/admin/auth/reset-password", (ctx) => {
    ctx.limiter("admin-reset-ip", ctx.ip, 10, 3600e3);
    const invalid = new HttpError(400, "INVALID_RESET", "This recovery link is invalid or has expired");
    const r = db.prepare("SELECT * FROM admin_recovery_requests WHERE token_hash=? AND used_at IS NULL AND expires_at>?").get(sha256(String(ctx.body.token || "")), now());
    if (!r || r.attempts >= 5) throw invalid;
    const a = db.prepare("SELECT * FROM admin_accounts WHERE id=?").get(r.admin_id);
    if (a.mfa_enabled && !verifyTotp(decrypt(config.dataKey, a.mfa_secret_enc).toString(), String(ctx.body.mfa_code || ""))) {
      db.prepare("UPDATE admin_recovery_requests SET attempts=attempts+1 WHERE id=?").run(r.id); throw bad("Incorrect verification code", "MFA_INVALID");
    }
    if (ctx.body.new_password !== ctx.body.confirm_password) throw bad("Passwords do not match", "VALIDATION");
    checkPassword(ctx.body.new_password, { email: a.email });
    tx(db, () => {
      db.prepare("UPDATE admin_accounts SET password_hash=?, password_changed_at=? WHERE id=?").run(hashPassword(ctx.body.new_password), now(), a.id);
      db.prepare("UPDATE admin_recovery_requests SET used_at=? WHERE admin_id=? AND used_at IS NULL").run(now(), a.id);
      revokeAdminSessions(app, a.id, "PASSWORD_RESET");
      audit(app, { actorType: "ADMIN", actorId: a.id, action: "ADMIN_PASSWORD_RESET", ip: ctx.ip });
    });
    return { ok: true };
  });

  // ================= Overview =================
  add("GET", "/api/v1/admin/dashboard", P(), () => {
    const n = (sql, ...p) => db.prepare(sql).get(...p).n;
    return {
      total_users: n("SELECT COUNT(*) n FROM users WHERE deleted_at IS NULL"),
      active_users: n("SELECT COUNT(*) n FROM users WHERE account_status='ACTIVE' AND deleted_at IS NULL"),
      suspended_users: n("SELECT COUNT(*) n FROM users WHERE account_status='SUSPENDED'"),
      frozen_profiles: n("SELECT COUNT(*) n FROM user_role_assignments WHERE status='FROZEN' AND deleted_at IS NULL"),
      pending_verifications: n("SELECT COUNT(*) n FROM user_role_assignments WHERE status='PENDING_VERIFICATION' AND deleted_at IS NULL"),
      approved_profiles: n("SELECT COUNT(*) n FROM user_role_assignments WHERE status='APPROVED' AND deleted_at IS NULL"),
      rejected_applications: n("SELECT COUNT(*) n FROM user_role_assignments WHERE status='REJECTED' AND deleted_at IS NULL"),
      organisations: n("SELECT COUNT(*) n FROM organisations WHERE deleted_at IS NULL"),
      active_roles: n("SELECT COUNT(*) n FROM roles WHERE is_active=1"),
      open_appeals: n("SELECT COUNT(*) n FROM appeals WHERE status='OPEN'"),
      by_role: db.prepare(`SELECT r.name, COUNT(*) total, SUM(a.status='APPROVED') approved FROM user_role_assignments a JOIN roles r ON r.id=a.role_id
        WHERE a.deleted_at IS NULL GROUP BY r.id ORDER BY total DESC LIMIT 10`).all(),
      recent: db.prepare("SELECT action,target_type,target_id,reason,created_at FROM admin_audit_logs ORDER BY seq DESC LIMIT 8").all(),
    };
  });

  // ================= Users =================
  add("GET", "/api/v1/admin/users", P("users.read"), (ctx) => {
    const { q = "", status = "", role = "", verification = "", from = "", to = "", page = "1" } = ctx.query;
    const where = ["u.deleted_at IS NULL"], p = [];
    if (q) {
      const like = `%${q.toLowerCase()}%`;
      if (pii(ctx)) { where.push("(LOWER(u.account_no) LIKE ? OR LOWER(u.full_name) LIKE ? OR EXISTS (SELECT 1 FROM user_contacts c WHERE c.user_id=u.id AND LOWER(c.value) LIKE ?))"); p.push(like, like, like); }
      else { where.push("(LOWER(u.account_no) LIKE ? OR LOWER(u.full_name) LIKE ?)"); p.push(like, like); }
    }
    if (status) { where.push("u.account_status=?"); p.push(status); }
    if (role) { where.push("EXISTS (SELECT 1 FROM user_role_assignments a JOIN roles r ON r.id=a.role_id WHERE a.user_id=u.id AND a.deleted_at IS NULL AND (r.slug=? OR r.id=?))"); p.push(role, role); }
    if (verification) { where.push("EXISTS (SELECT 1 FROM user_role_assignments a WHERE a.user_id=u.id AND a.deleted_at IS NULL AND a.verification_status=?)"); p.push(verification); }
    if (from) { where.push("u.created_at>=?"); p.push(from); } if (to) { where.push("u.created_at<=?"); p.push(to + "T23:59:59Z"); }
    const pg = Math.max(1, parseInt(page) || 1), W = where.join(" AND ");
    const total = db.prepare(`SELECT COUNT(*) n FROM users u WHERE ${W}`).get(...p).n;
    const rows = db.prepare(`SELECT u.id,u.account_no,u.full_name,u.account_status,u.created_at FROM users u WHERE ${W} ORDER BY u.seq DESC LIMIT 25 OFFSET ?`).all(...p, (pg - 1) * 25);
    const users = rows.map((u) => ({ ...u,
      profiles: db.prepare("SELECT r.name role, a.status, a.verification_status FROM user_role_assignments a JOIN roles r ON r.id=a.role_id WHERE a.user_id=? AND a.deleted_at IS NULL").all(u.id),
      mobile_status: db.prepare("SELECT status FROM user_contacts WHERE user_id=? AND kind='MOBILE'").get(u.id)?.status ?? "NOT_VERIFIED",
      email_status: db.prepare("SELECT status FROM user_contacts WHERE user_id=? AND kind='EMAIL'").get(u.id)?.status ?? "NOT_VERIFIED" }));
    return { total, page: pg, users };
  });
  add("GET", "/api/v1/admin/users/{id}", P("users.read"), (ctx) => {
    const u = db.prepare("SELECT * FROM users WHERE id=? AND deleted_at IS NULL").get(ctx.params.id);
    if (!u) throw notFound("User not found");
    const c = (k) => { const r = db.prepare("SELECT value,status,verified_at FROM user_contacts WHERE user_id=? AND kind=?").get(u.id, k); return r && { ...r, value: pii(ctx) ? r.value : (k === "MOBILE" ? maskMobile(r.value) : maskEmail(r.value)) }; };
    const idv = db.prepare("SELECT status,last4 FROM identity_verifications WHERE user_id=?").get(u.id);
    return {
      account: { id: u.id, account_no: u.account_no, full_name: u.full_name, account_status: u.account_status, status_reason: u.status_reason, created_at: u.created_at },
      mobile: c("MOBILE"), email: c("EMAIL"),
      identity: { status: idv?.status || "NOT_PROVIDED", masked: idv?.last4 ? `XXXX XXXX ${idv.last4}` : null },
      profiles: db.prepare("SELECT * FROM user_role_assignments WHERE user_id=? AND deleted_at IS NULL").all(u.id).map((a) => profileView(app, u.id, a)),
      status_history: db.prepare("SELECT from_status,to_status,reason,actor_type,created_at FROM account_status_history WHERE user_id=? ORDER BY created_at DESC").all(u.id),
      login_activity: db.prepare("SELECT event,ip,created_at FROM security_events WHERE subject_type='USER' AND subject_id=? ORDER BY created_at DESC LIMIT 30").all(u.id),
      appeals: db.prepare("SELECT id,message,status,resolution,created_at FROM appeals WHERE user_id=? ORDER BY created_at DESC").all(u.id),
    };
  });
  add("GET", "/api/v1/admin/users/{id}/profiles", P("users.read"), (ctx) => {
    if (!db.prepare("SELECT 1 FROM users WHERE id=?").get(ctx.params.id)) throw notFound("User not found");
    return { profiles: db.prepare("SELECT * FROM user_role_assignments WHERE user_id=? AND deleted_at IS NULL").all(ctx.params.id).map((a) => profileView(app, ctx.params.id, a)) };
  });

  const setAccountStatus = (ctx, to, action) => {
    const reason = reasonOf(ctx.body), u = db.prepare("SELECT * FROM users WHERE id=? AND deleted_at IS NULL").get(ctx.params.id);
    if (!u) throw notFound("User not found");
    if (u.account_status === to) throw new HttpError(409, "NO_CHANGE", `Account is already ${to.toLowerCase()}`);
    tx(db, () => {
      db.prepare("UPDATE users SET account_status=?, status_reason=?, updated_at=? WHERE id=?").run(to, reason, now(), u.id);
      db.prepare("INSERT INTO account_status_history (id,user_id,from_status,to_status,reason,actor_type,actor_id) VALUES (?,?,?,?,?,?,?)").run(uuid(), u.id, u.account_status, to, reason, "ADMIN", ctx.admin.id);
      db.prepare("INSERT INTO admin_actions (id,admin_id,action,target_type,target_id,reason,previous_status,new_status) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), ctx.admin.id, action, "USER", u.id, reason, u.account_status, to);
      audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action, targetType: "USER", targetId: u.id, reason, previous: u.account_status, next: to, ip: ctx.ip });
      if (to !== "ACTIVE") revokeUserSessions(app, u.id, action);
      notify(app, u.id, "ACCOUNT", to === "ACTIVE" ? "Your account access was restored" : `Your account is now ${to.toLowerCase()}`, `Reason: ${reason}. You can appeal this decision from the sign-in page.`);
    });
    return { id: u.id, account_status: to };
  };
  add("POST", "/api/v1/admin/users/{id}/suspend", P("users.manage"), (ctx) => setAccountStatus(ctx, "SUSPENDED", "ACCOUNT_SUSPENDED"));
  add("POST", "/api/v1/admin/users/{id}/restore", P("users.manage"), (ctx) => setAccountStatus(ctx, "ACTIVE", "ACCOUNT_RESTORED"));
  add("POST", "/api/v1/admin/users/{id}/deactivate", P("users.manage"), (ctx) => setAccountStatus(ctx, "DEACTIVATED", "ACCOUNT_DEACTIVATED"));
  add("POST", "/api/v1/admin/users/{id}/freeze", P("users.manage"), (ctx) => setAccountStatus(ctx, "FROZEN", "ACCOUNT_FROZEN"));

  // ================= Profile review & restriction =================
  const getProfile = (id) => {
    const a = db.prepare("SELECT * FROM user_role_assignments WHERE id=? AND deleted_at IS NULL").get(id);
    if (!a) throw notFound("Profile not found");
    return a;
  };
  function transition(ctx, { action, from, to, ver, noteKey, permission }) {
    const reason = reasonOf(ctx.body), a = getProfile(ctx.params.id);
    if (from && !from.includes(a.status)) throw new HttpError(409, "INVALID_TRANSITION", `A ${a.status.toLowerCase().replace("_", " ")} profile cannot be ${action.toLowerCase().replace("profile_", "")}`);
    const role = db.prepare("SELECT name FROM roles WHERE id=?").get(a.role_id);
    const restricting = ["FROZEN", "SUSPENDED"].includes(to);
    tx(db, () => {
      db.prepare(`UPDATE user_role_assignments SET status=?, verification_status=COALESCE(?,verification_status), admin_note=?,
        status_before_restriction=?, approved_at=CASE WHEN ?='APPROVED' THEN ? ELSE approved_at END, updated_at=? WHERE id=?`)
        .run(to, ver ?? null, reason, restricting ? a.status : null, to, now(), now(), a.id);
      db.prepare("INSERT INTO verification_status_history (id,assignment_id,field,from_value,to_value,reason,actor_type,actor_id) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), a.id, "status", a.status, to, reason, "ADMIN", ctx.admin.id);
      if (ver && ver !== a.verification_status) db.prepare("INSERT INTO verification_status_history (id,assignment_id,field,from_value,to_value,reason,actor_type,actor_id) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), a.id, "verification_status", a.verification_status, ver, reason, "ADMIN", ctx.admin.id);
      db.prepare("UPDATE verification_requests SET status=?, reviewed_by=?, reviewed_at=?, decision_reason=? WHERE assignment_id=? AND reviewed_at IS NULL").run(to, ctx.admin.id, now(), reason, a.id);
      db.prepare("INSERT INTO admin_actions (id,admin_id,action,target_type,target_id,reason,previous_status,new_status) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), ctx.admin.id, action, "PROFILE", a.id, reason, a.status, to);
      audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action, targetType: "PROFILE", targetId: a.id, reason, previous: a.status, next: to, detail: { user_id: a.user_id, role: role.name }, ip: ctx.ip });
      if (restricting || to === "REJECTED") db.prepare("UPDATE user_sessions SET active_profile_id=NULL WHERE user_id=? AND active_profile_id=?").run(a.user_id, a.id);
      notify(app, a.user_id, "PROFILE", `Your ${role.name} profile: ${to.replace("_", " ").toLowerCase()}`, `Reason: ${reason}. Your other profiles are not affected${to === "DRAFT" ? "" : "."}`);
    });
    return profileView(app, a.user_id, getProfile(a.id));
  }
  const REV = P("profiles.review"), RES = P("profiles.restrict");
  add("POST", "/api/v1/admin/profiles/{id}/approve", REV, (ctx) => transition(ctx, { action: "PROFILE_APPROVED", from: ["SUBMITTED", "PENDING_VERIFICATION", "REJECTED"], to: "APPROVED", ver: "VERIFIED" }));
  add("POST", "/api/v1/admin/profiles/{id}/reject", REV, (ctx) => transition(ctx, { action: "PROFILE_REJECTED", from: ["SUBMITTED", "PENDING_VERIFICATION"], to: "REJECTED", ver: "FAILED" }));
  add("POST", "/api/v1/admin/profiles/{id}/request-documents", REV, (ctx) => transition(ctx, { action: "PROFILE_DOCUMENTS_REQUESTED", from: ["SUBMITTED", "PENDING_VERIFICATION"], to: "DRAFT", ver: "PENDING" }));
  add("POST", "/api/v1/admin/profiles/{id}/mark-pending", REV, (ctx) => transition(ctx, { action: "PROFILE_MARKED_PENDING", from: ["SUBMITTED", "APPROVED", "REJECTED", "EXPIRED"], to: "PENDING_VERIFICATION", ver: "PENDING" }));
  add("POST", "/api/v1/admin/profiles/{id}/freeze", RES, (ctx) => transition(ctx, { action: "PROFILE_FROZEN", from: ["DRAFT", "SUBMITTED", "PENDING_VERIFICATION", "APPROVED"], to: "FROZEN" }));
  add("POST", "/api/v1/admin/profiles/{id}/suspend", RES, (ctx) => transition(ctx, { action: "PROFILE_SUSPENDED", from: ["DRAFT", "SUBMITTED", "PENDING_VERIFICATION", "APPROVED", "FROZEN"], to: "SUSPENDED" }));
  add("POST", "/api/v1/admin/profiles/{id}/restore", RES, (ctx) => {
    const a = getProfile(ctx.params.id);
    const back = ["APPROVED", "PENDING_VERIFICATION", "SUBMITTED", "DRAFT"].includes(a.status_before_restriction) ? a.status_before_restriction : "PENDING_VERIFICATION";
    return transition(ctx, { action: "PROFILE_RESTORED", from: ["FROZEN", "SUSPENDED"], to: back });
  });
  const denyOp = (ctx, deny) => {
    const reason = reasonOf(ctx.body), a = getProfile(ctx.params.id), code = str(ctx.body.permission, "Permission", { max: 80 });
    const granted = db.prepare("SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE rp.role_id=?").all(a.role_id).map((r) => r.code);
    if (!granted.includes(code)) throw bad("That permission is not part of this role", "VALIDATION");
    tx(db, () => {
      if (deny) db.prepare("INSERT INTO profile_permissions (id,assignment_id,permission_code,reason,admin_id) VALUES (?,?,?,?,?)").run(uuid(), a.id, code, reason, ctx.admin.id);
      else db.prepare("UPDATE profile_permissions SET revoked_at=? WHERE assignment_id=? AND permission_code=? AND revoked_at IS NULL").run(now(), a.id, code);
      db.prepare("INSERT INTO admin_actions (id,admin_id,action,target_type,target_id,reason,previous_status,new_status) VALUES (?,?,?,?,?,?,?,?)").run(uuid(), ctx.admin.id, deny ? "PERMISSION_DENIED" : "PERMISSION_ALLOWED", "PROFILE", a.id, reason, deny ? "ALLOWED" : "DENIED", deny ? "DENIED" : "ALLOWED");
      audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: deny ? "PERMISSION_DENIED" : "PERMISSION_ALLOWED", targetType: "PROFILE", targetId: a.id, reason, previous: deny ? "ALLOWED" : "DENIED", next: deny ? "DENIED" : "ALLOWED", detail: { permission: code }, ip: ctx.ip });
      notify(app, a.user_id, "PROFILE", deny ? "An action on your profile was restricted" : "A restriction on your profile was lifted", `Reason: ${reason}`);
    });
    return profileView(app, a.user_id, getProfile(a.id));
  };
  add("POST", "/api/v1/admin/profiles/{id}/deny-permission", RES, (ctx) => denyOp(ctx, true));
  add("POST", "/api/v1/admin/profiles/{id}/allow-permission", RES, (ctx) => denyOp(ctx, false));
  add("GET", "/api/v1/admin/profiles/{id}/history", P("users.read"), (ctx) => ({
    history: db.prepare("SELECT field,from_value,to_value,reason,actor_type,created_at FROM verification_status_history WHERE assignment_id=? ORDER BY created_at DESC").all(getProfile(ctx.params.id).id) }));

  add("GET", "/api/v1/admin/approvals", P("profiles.review"), (ctx) => {
    const st = ctx.query.status || "PENDING_VERIFICATION";
    return {
      profiles: db.prepare(`SELECT a.id, a.status, a.submitted_at, r.name role, u.account_no, u.full_name, u.id user_id FROM user_role_assignments a
        JOIN roles r ON r.id=a.role_id JOIN users u ON u.id=a.user_id WHERE a.status=? AND a.deleted_at IS NULL ORDER BY a.submitted_at`).all(st),
      appeals: db.prepare("SELECT ap.id, ap.message, ap.status, ap.created_at, u.account_no, u.full_name, u.id user_id FROM appeals ap JOIN users u ON u.id=ap.user_id WHERE ap.status='OPEN' ORDER BY ap.created_at").all(),
    };
  });
  add("POST", "/api/v1/admin/appeals/{id}/resolve", P("profiles.review"), (ctx) => {
    const reason = reasonOf(ctx.body), ap = db.prepare("SELECT * FROM appeals WHERE id=?").get(ctx.params.id);
    if (!ap) throw notFound("Appeal not found");
    db.prepare("UPDATE appeals SET status='RESOLVED', resolution=?, resolved_by=?, resolved_at=? WHERE id=?").run(reason, ctx.admin.id, now(), ap.id);
    audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: "APPEAL_RESOLVED", targetType: "APPEAL", targetId: ap.id, reason, ip: ctx.ip });
    notify(app, ap.user_id, "ACCOUNT", "Your appeal was reviewed", reason);
    return { ok: true };
  });

  // ================= Documents (access is logged) =================
  add("GET", "/api/v1/admin/users/{id}/documents", P("documents.review"), (ctx) => ({
    documents: db.prepare("SELECT id,assignment_id,label,mime,size,uploaded_at FROM verification_documents WHERE user_id=? AND deleted_at IS NULL").all(ctx.params.id) }));
  add("GET", "/api/v1/admin/documents/{id}/download", P("documents.review"), (ctx) => {
    const d = db.prepare("SELECT * FROM verification_documents WHERE id=? AND deleted_at IS NULL").get(ctx.params.id);
    if (!d) throw notFound("Document not found");
    audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: "DOCUMENT_VIEWED", targetType: "DOCUMENT", targetId: d.id, detail: { user_id: d.user_id }, ip: ctx.ip });
    return { filename: d.original_name, mime: d.mime, data_base64: readDoc(app, d).toString("base64") };
  });

  // ================= Roles (the catalogue is configurable) =================
  add("GET", "/api/v1/admin/roles", P("roles.manage"), () => ({
    roles: db.prepare("SELECT r.*, c.name category_name, c.slug category_slug FROM roles r JOIN role_categories c ON c.id=r.category_id ORDER BY c.sort, r.sort").all().map((r) => ({
      ...roleView(r), permissions: db.prepare("SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE rp.role_id=?").all(r.id).map((x) => x.code),
      holders: db.prepare("SELECT COUNT(*) n FROM user_role_assignments WHERE role_id=? AND deleted_at IS NULL").get(r.id).n })),
    categories: db.prepare("SELECT id,slug,name FROM role_categories ORDER BY sort").all(), permissions: db.prepare("SELECT code FROM permissions ORDER BY code").all().map((p) => p.code) }));
  const validSchema = (s) => {
    if (!Array.isArray(s) || s.length > 40) throw bad("onboarding_schema must be a list of up to 40 fields", "VALIDATION");
    return s.map((f) => {
      if (!/^[a-z][a-z0-9_]{1,40}$/.test(f?.key || "")) throw bad("Field keys must be lowercase letters, digits and underscores", "VALIDATION");
      if (!["text", "textarea", "number", "select", "checkbox", "tel"].includes(f.type)) throw bad("Unsupported field type", "VALIDATION");
      if (f.type === "select" && (!Array.isArray(f.options) || !f.options.length)) throw bad("Select fields need options", "VALIDATION");
      return { key: f.key, label: str(f.label, "Field label", { max: 160 }), type: f.type, required: !!f.required, ...(f.type === "select" ? { options: f.options.map(String) } : {}) };
    });
  };
  const validPerms = (list) => {
    if (!Array.isArray(list)) throw bad("permissions must be a list", "VALIDATION");
    for (const c of list) {
      if (/^admin[._]/i.test(String(c)) || ADMIN_PERMISSIONS.includes(c)) throw forbidden("Administrative permissions can never be attached to a user role", "ADMIN_ROLE_FORBIDDEN");
      if (!db.prepare("SELECT 1 FROM permissions WHERE code=?").get(c)) throw bad(`Unknown permission ${c}`, "VALIDATION");
    }
    return list;
  };
  const applyRole = (id, b, ctx, isNew) => tx(db, () => {
    const f = [], p = [];
    const set = (col, v) => { f.push(`${col}=?`); p.push(v); };
    if (b.name !== undefined) set("name", str(b.name, "Name", { max: 80 }));
    if (b.description !== undefined) set("description", str(b.description, "Description", { optional: true, max: 400 }));
    if (b.is_active !== undefined) set("is_active", b.is_active ? 1 : 0);
    if (b.requires_verification !== undefined) set("requires_verification", b.requires_verification ? 1 : 0);
    if (b.onboarding_schema !== undefined) set("onboarding_schema", JSON.stringify(validSchema(b.onboarding_schema)));
    if (b.required_documents !== undefined) { if (!Array.isArray(b.required_documents)) throw bad("required_documents must be a list", "VALIDATION"); set("required_documents", JSON.stringify(b.required_documents.map((d) => str(d, "Document", { max: 120 })))); }
    if (f.length) db.prepare(`UPDATE roles SET ${f.join(",")}, updated_at=? WHERE id=?`).run(...p, now(), id);
    if (b.permissions !== undefined) {
      validPerms(b.permissions);
      db.prepare("DELETE FROM role_permissions WHERE role_id=?").run(id);
      for (const c of b.permissions) db.prepare("INSERT INTO role_permissions SELECT ?, id FROM permissions WHERE code=?").run(id, c);
    }
    audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: isNew ? "ROLE_CREATED" : "ROLE_UPDATED", targetType: "ROLE", targetId: id, reason: b.reason ?? null, detail: { changed: Object.keys(b) }, ip: ctx.ip });
  });
  add("POST", "/api/v1/admin/roles", P("roles.manage"), (ctx) => {
    const b = ctx.body, name = str(b.name, "Name", { max: 80 });
    const cat = db.prepare("SELECT id FROM role_categories WHERE id=? OR slug=?").get(b.category_id, b.category_id);
    if (!cat) throw bad("Choose a category", "VALIDATION");
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (db.prepare("SELECT 1 FROM roles WHERE slug=?").get(slug)) throw new HttpError(409, "ROLE_EXISTS", "A role with this name already exists");
    const id = uuid();
    db.prepare("INSERT INTO roles (id,slug,category_id,name,sort) VALUES (?,?,?,?,(SELECT COALESCE(MAX(sort),0)+1 FROM roles))").run(id, slug, cat.id, name);
    applyRole(id, { ...b, permissions: b.permissions ?? ["community.basic"] }, ctx, true);
    return created({ id });
  });
  add("PATCH", "/api/v1/admin/roles/{id}", P("roles.manage"), (ctx) => {
    if (!db.prepare("SELECT 1 FROM roles WHERE id=?").get(ctx.params.id)) throw notFound("Role not found");
    applyRole(ctx.params.id, ctx.body, ctx, false); return { ok: true };
  });

  // ================= Audit, security, organisations, settings =================
  add("GET", "/api/v1/admin/audit-logs", P("audit.read"), (ctx) => {
    const w = [], p = [];
    for (const [k, col] of [["action", "action"], ["target_id", "target_id"], ["actor_id", "actor_id"], ["target_type", "target_type"]]) if (ctx.query[k]) { w.push(`${col}=?`); p.push(ctx.query[k]); }
    const pg = Math.max(1, parseInt(ctx.query.page) || 1);
    return { logs: db.prepare(`SELECT seq,id,actor_type,actor_id,action,target_type,target_id,reason,previous_status,new_status,detail,created_at FROM admin_audit_logs ${w.length ? "WHERE " + w.join(" AND ") : ""} ORDER BY seq DESC LIMIT 50 OFFSET ?`).all(...p, (pg - 1) * 50) };
  });
  add("GET", "/api/v1/admin/audit-logs/verify", P("audit.read"), () => verifyAuditChain(app));
  add("GET", "/api/v1/admin/security", P("security.read"), () => ({
    failed_logins_24h: db.prepare("SELECT COUNT(*) n FROM login_attempts WHERE success=0 AND created_at>?").get(Date.now() - 864e5).n,
    events: db.prepare("SELECT subject_type,subject_id,event,ip,created_at FROM security_events ORDER BY created_at DESC LIMIT 50").all(),
    admin_sessions: db.prepare("SELECT s.id, a.admin_code, s.ip, s.created_at, s.last_seen_at FROM admin_sessions s JOIN admin_accounts a ON a.id=s.admin_id WHERE s.revoked_at IS NULL AND s.expires_at>?").all(now()),
    audit_chain: verifyAuditChain(app) }));
  add("GET", "/api/v1/admin/organisations", P("users.read"), () => ({ organisations: db.prepare("SELECT id,name,registration_no,status,created_at FROM organisations WHERE deleted_at IS NULL").all(),
    note: "Organisation accounts and memberships are modelled in the database; their workflows are not built yet." }));
  add("GET", "/api/v1/admin/settings", P("settings.manage"), () => ({ settings: Object.fromEntries(db.prepare("SELECT key,value FROM settings").all().map((s) => [s.key, s.value])),
    runtime: { delivery_mode: config.devDelivery ? "DEVELOPMENT (codes shown in API responses)" : "PRODUCTION", sms_provider: config.smsProvider || "not configured", email_provider: config.emailProvider || "not configured" } }));
  add("PATCH", "/api/v1/admin/settings", P("settings.manage"), (ctx) => {
    for (const [k, v] of Object.entries(ctx.body.settings || {})) {
      if (!/^[a-z_]{2,40}$/.test(k)) throw bad("Invalid setting key", "VALIDATION");
      db.prepare("INSERT INTO settings (key,value) VALUES (?,?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(k, String(v).slice(0, 500));
    }
    audit(app, { actorType: "ADMIN", actorId: ctx.admin.id, action: "SETTINGS_UPDATED", detail: { keys: Object.keys(ctx.body.settings || {}) }, ip: ctx.ip });
    return { ok: true };
  });

  // ================= Controlled administrator invitations (no public signup) =================
  add("GET", "/api/v1/admin/admins", P("admins.manage"), () => ({ admins: db.prepare("SELECT id,admin_code,email,name,is_super,status,mfa_enabled FROM admin_accounts").all().map((a) => ({ ...a,
    permissions: db.prepare("SELECT permission FROM admin_permissions WHERE admin_id=?").all(a.id).map((x) => x.permission) })) }));
  // Single-administrator policy: inviting or creating additional admins is disabled (also blocked by a database trigger).
  const single = () => { throw forbidden("This system allows only one administrator account", "SINGLE_ADMIN"); };
  add("POST", "/api/v1/admin/admins/invite", P("admins.manage"), single);
  add("POST", "/api/v1/admin/auth/accept-invite", single);
  // ================= One-time administrator setup (exactly one administrator can ever be created) =================
  const adminExists = () => !!db.prepare("SELECT 1 FROM admin_accounts").get();
  add("GET", "/api/v1/admin/setup/status", () => ({ open: !adminExists() && !!app.setupKey }));
  add("POST", "/api/v1/admin/setup", (ctx) => {
    ctx.limiter("admin-setup", ctx.ip, 10, 15 * 60e3);
    if (adminExists()) throw forbidden("This system allows only one administrator account", "SINGLE_ADMIN");
    if (!app.setupKey) throw forbidden("Administrator setup is disabled on this server.", "SETUP_DISABLED");
    const b = ctx.body;
    if (!safeEqual(sha256(String(b.setup_key || "").trim()), sha256(app.setupKey))) throw forbidden("Incorrect setup key", "SETUP_KEY");
    const name = str(b.full_name, "Full name", { min: 2, max: 120 });
    const email = normEmail(b.email, false), mobile = normMobile(b.mobile);
    const dob = normDob(b.dob), addr = parseAddress(b), lang = str(b.preferred_language, "Preferred language", { optional: true, max: 40 });
    if (b.consent_privacy !== true) throw bad("You must accept the privacy terms", "CONSENT_REQUIRED");
    if (b.password !== b.confirm_password) throw bad("Passwords do not match", "VALIDATION");
    checkPassword(b.password, { mobile, email, name });
    const proof = (kind, value) => {
      const p = verifyToken(b[kind.toLowerCase() + "_proof"], config.jwtSecret);
      return !!(value && p && p.k === kind && p.h === hmac(config.otpPepper, kind + ":" + value));
    };
    if (!proof("EMAIL", email)) throw bad("Verify the administrator email with the code first", "EMAIL_NOT_VERIFIED");
    const mobileOk = proof("MOBILE", mobile);
    const cols = ["id", "admin_code", "email", "name", "password_hash", "is_super", "password_changed_at", "dob", "mobile", "mobile_verified_at", "email_verified_at", "preferred_language",
      "country", "state", "district", "city_village", "locality", "pincode", "address_line", "latitude", "longitude"];
    const id = uuid(), t = now();
    const vals = [id, "HC-ADMIN-0001", email, name, hashPassword(b.password), 1, t, dob, mobile, mobileOk ? t : null, t, lang,
      addr.country, addr.state, addr.district, addr.city_village, addr.locality, addr.pincode, addr.address_line, addr.latitude, addr.longitude];
    try {
      tx(db, () => {
        db.prepare(`INSERT INTO admin_accounts (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...vals);
        audit(app, { actorType: "SYSTEM", action: "ADMIN_CREATED_VIA_SETUP", targetType: "ADMIN", targetId: id, ip: ctx.ip });
      });
    } catch (e) {
      if (/Only one administrator/i.test(String(e.message))) throw forbidden("This system allows only one administrator account", "SINGLE_ADMIN");
      throw e;
    }
    app.setupKey = "";   // setup is closed for good
    return created({ ok: true, admin_code: "HC-ADMIN-0001", email, message: "Administrator account created. You can sign in now." });
  });
  void revokeUserSessions;
}