// Shared services: audit log, notifications, delivery, sessions and auth middleware.
import fs from "node:fs";
import { uuid, sha256, hmac, randomToken, signToken, verifyToken, randomDigits } from "../lib/crypto.js";
import { now, tx } from "../db.js";
import { HttpError, unauthorized, forbidden, cookie } from "../lib/http.js";

// ---- Immutable, hash-chained audit trail (rows cannot be updated or deleted: see triggers).
export function audit(app, e) {
  const run = () => {
    const last = app.db.prepare("SELECT hash FROM admin_audit_logs ORDER BY seq DESC LIMIT 1").get();
    const prev = last?.hash || "GENESIS", id = uuid(), at = now();
    const row = [e.actorType, e.actorId ?? null, e.action, e.targetType ?? null, e.targetId ?? null, e.reason ?? null,
      e.previous ?? null, e.next ?? null, e.detail ? JSON.stringify(e.detail) : null, e.ip ?? null];
    const hash = sha256(prev + id + at + JSON.stringify(row));
    app.db.prepare(`INSERT INTO admin_audit_logs (id,actor_type,actor_id,action,target_type,target_id,reason,previous_status,new_status,detail,ip,created_at,prev_hash,hash)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).run(id, ...row, at, prev, hash);
  };
  tx(app.db, run);
}
export function verifyAuditChain(app) {
  let prev = "GENESIS";
  for (const r of app.db.prepare("SELECT * FROM admin_audit_logs ORDER BY seq").all()) {
    const row = [r.actor_type, r.actor_id, r.action, r.target_type, r.target_id, r.reason, r.previous_status, r.new_status, r.detail, r.ip];
    if (r.prev_hash !== prev || r.hash !== sha256(prev + r.id + r.created_at + JSON.stringify(row))) return { ok: false, brokenAtSeq: r.seq };
    prev = r.hash;
  }
  return { ok: true };
}

export const notify = (app, userId, type, title, body = "") =>
  app.db.prepare("INSERT INTO notifications (id,user_id,type,title,body) VALUES (?,?,?,?,?)").run(uuid(), userId, type, title, body);

export const secEvent = (app, subjectType, subjectId, event, detail, ip) =>
  app.db.prepare("INSERT INTO security_events (id,subject_type,subject_id,event,detail,ip) VALUES (?,?,?,?,?,?)")
    .run(uuid(), subjectType, subjectId ?? null, event, detail ? JSON.stringify(detail) : null, ip ?? null);

// ---- Message delivery. Real SMS/email providers must be plugged in here (see README "External configuration").
export function deliver(app, { channel, to, subject, body }) {
  if (app.config.devDelivery) {
    app.db.prepare("INSERT INTO dev_outbox (id,channel,recipient,subject,body) VALUES (?,?,?,?,?)").run(uuid(), channel, to, subject ?? null, body);
    return { dev: true };
  }
  const provider = channel === "SMS" ? app.config.smsProvider : app.config.emailProvider;
  if (!provider) throw new HttpError(503, "DELIVERY_NOT_CONFIGURED", channel === "SMS"
    ? "SMS delivery is not configured on this server" : "Email delivery is not configured on this server");
  // Add the adapter for `provider` here. Until then nothing is sent and no verification is faked.
  throw new HttpError(503, "DELIVERY_NOT_CONFIGURED", `No adapter is installed for provider "${provider}"`);
}

// ---- Sessions and tokens
const iso = (ms) => new Date(Date.now() + ms).toISOString();

export function startSession(app, ctx, { subject, userId, adminId, mfaPassed = 1 }) {
  const sid = uuid(), cfg = app.config, admin = subject === "ADMIN";
  const ttl = admin ? cfg.adminSessionMaxMs : cfg.refreshTtlMs;
  if (admin) app.db.prepare("INSERT INTO admin_sessions (id,admin_id,ip,user_agent,mfa_passed,last_seen_at,expires_at) VALUES (?,?,?,?,?,?,?)")
    .run(sid, adminId, ctx.ip, ctx.ua, mfaPassed, now(), iso(ttl));
  else {
    app.db.prepare("INSERT INTO user_sessions (id,user_id,ip,user_agent,last_seen_at,expires_at) VALUES (?,?,?,?,?,?)")
      .run(sid, userId, ctx.ip, ctx.ua, now(), iso(ttl));
    const dh = hmac(app.config.otpPepper, ctx.ua || "unknown");
    app.db.prepare(`INSERT INTO user_devices (id,user_id,device_hash,label,last_seen_at) VALUES (?,?,?,?,?)
      ON CONFLICT(user_id,device_hash) DO UPDATE SET last_seen_at=excluded.last_seen_at`).run(uuid(), userId, dh, ctx.ua.slice(0, 80), now());
  }
  return issueTokens(app, ctx, subject, sid, admin ? adminId : userId);
}

export function issueTokens(app, ctx, subject, sid, subId) {
  const cfg = app.config, admin = subject === "ADMIN";
  const refresh = randomToken(32);
  const ttl = admin ? Math.min(cfg.adminSessionMaxMs, cfg.refreshTtlMs) : cfg.refreshTtlMs;
  app.db.prepare("INSERT INTO refresh_tokens (id,subject_type,session_id,token_hash,expires_at) VALUES (?,?,?,?,?)")
    .run(uuid(), subject, sid, sha256(refresh), iso(ttl));
  const access = signToken({ sub: subId, sid, aud: admin ? "admin" : "user", exp: Date.now() + (admin ? cfg.adminAccessTtlMs : cfg.accessTtlMs) }, cfg.jwtSecret);
  ctx.setCookies.push(cookie(admin ? "hc_art" : "hc_rt", refresh, { path: admin ? "/api/v1/admin/auth" : "/api/v1/auth", maxAgeMs: ttl, secure: cfg.isProd }));
  return { access_token: access, expires_in: Math.floor((admin ? cfg.adminAccessTtlMs : cfg.accessTtlMs) / 1000) };
}

export function rotateRefresh(app, ctx, subject) {
  const raw = ctx.cookies[subject === "ADMIN" ? "hc_art" : "hc_rt"];
  if (!raw) throw unauthorized("Session expired");
  const row = app.db.prepare("SELECT * FROM refresh_tokens WHERE token_hash=? AND subject_type=?").get(sha256(raw), subject);
  if (!row) throw unauthorized("Session expired");
  const table = subject === "ADMIN" ? "admin_sessions" : "user_sessions";
  if (row.used_at || row.revoked_at) {            // reuse of a rotated token = likely theft: kill the whole session
    app.db.prepare(`UPDATE ${table} SET revoked_at=?, revoke_reason='REFRESH_REUSE' WHERE id=? AND revoked_at IS NULL`).run(now(), row.session_id);
    app.db.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE session_id=? AND revoked_at IS NULL").run(now(), row.session_id);
    throw unauthorized("Session expired");
  }
  const s = app.db.prepare(`SELECT * FROM ${table} WHERE id=?`).get(row.session_id);
  if (!s || s.revoked_at || s.expires_at < now() || row.expires_at < now()) throw unauthorized("Session expired");
  app.db.prepare("UPDATE refresh_tokens SET used_at=? WHERE id=?").run(now(), row.id);
  return { session: s, subId: subject === "ADMIN" ? s.admin_id : s.user_id };
}

export function revokeUserSessions(app, userId, reason, exceptSid) {
  const rows = app.db.prepare("SELECT id FROM user_sessions WHERE user_id=? AND revoked_at IS NULL").all(userId);
  for (const { id } of rows) {
    if (id === exceptSid) continue;
    app.db.prepare("UPDATE user_sessions SET revoked_at=?, revoke_reason=? WHERE id=?").run(now(), reason, id);
    app.db.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE session_id=? AND revoked_at IS NULL").run(now(), id);
  }
}
export function revokeAdminSessions(app, adminId, reason, exceptSid) {
  for (const { id } of app.db.prepare("SELECT id FROM admin_sessions WHERE admin_id=? AND revoked_at IS NULL").all(adminId)) {
    if (id === exceptSid) continue;
    app.db.prepare("UPDATE admin_sessions SET revoked_at=?, revoke_reason=? WHERE id=?").run(now(), reason, id);
    app.db.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE session_id=? AND revoked_at IS NULL").run(now(), id);
  }
}

// ---- Auth middleware
function bearer(ctx) {
  const h = ctx.req.headers.authorization || "";
  return h.startsWith("Bearer ") ? h.slice(7) : null;
}
export const requireUser = (app) => (ctx) => {
  const p = verifyToken(bearer(ctx), app.config.jwtSecret);
  if (!p || p.aud !== "user") throw unauthorized();         // admin tokens never work on user routes
  const s = app.db.prepare("SELECT * FROM user_sessions WHERE id=?").get(p.sid);
  if (!s || s.revoked_at || s.expires_at < now() || s.user_id !== p.sub) throw unauthorized("Session expired");
  const u = app.db.prepare("SELECT * FROM users WHERE id=? AND deleted_at IS NULL").get(p.sub);
  if (!u) throw unauthorized();
  if (u.account_status !== "ACTIVE" && u.account_status !== "PENDING_REVIEW")
    throw forbidden(`This account is ${u.account_status.toLowerCase()}. Contact support or submit an appeal.`, "ACCOUNT_RESTRICTED");
  ctx.user = u; ctx.session = s;
  app.db.prepare("UPDATE user_sessions SET last_seen_at=? WHERE id=?").run(now(), s.id);
};
export const requireAdmin = (app, permission) => (ctx) => {
  const p = verifyToken(bearer(ctx), app.config.jwtSecret);
  if (!p || p.aud !== "admin") throw unauthorized();        // user tokens never work on admin routes
  const s = app.db.prepare("SELECT * FROM admin_sessions WHERE id=?").get(p.sid);
  if (!s || s.revoked_at || s.expires_at < now() || s.admin_id !== p.sub || !s.mfa_passed) throw unauthorized("Session expired");
  const a = app.db.prepare("SELECT * FROM admin_accounts WHERE id=? AND status='ACTIVE'").get(p.sub);
  if (!a) throw unauthorized();
  const perms = a.is_super ? ["*"] : app.db.prepare("SELECT permission FROM admin_permissions WHERE admin_id=?").all(a.id).map((r) => r.permission);
  if (permission && !perms.includes("*") && !perms.includes(permission)) throw forbidden("Your administrator role does not allow this action", "ADMIN_PERMISSION");
  ctx.admin = a; ctx.adminSession = s; ctx.adminPerms = perms;
  app.db.prepare("UPDATE admin_sessions SET last_seen_at=? WHERE id=?").run(now(), s.id);
};

// ---- Brute-force protection by identifier (not by account existence)
export function checkLockout(app, kind, identifier) {
  const h = hmac(app.config.otpPepper, kind + ":" + identifier.toLowerCase());
  const since = Date.now() - app.config.lockout.windowMs;
  const fails = app.db.prepare("SELECT COUNT(*) n FROM login_attempts WHERE kind=? AND identifier_hash=? AND success=0 AND created_at>?").get(kind, h, since).n;
  if (fails >= app.config.lockout.maxFailures)
    throw new HttpError(429, "ACCOUNT_LOCKED", "Too many failed attempts. Try again in 15 minutes or reset your password.");
  return h;
}
export const recordAttempt = (app, kind, h, ip, success) => {
  app.db.prepare("INSERT INTO login_attempts (id,kind,identifier_hash,ip,success,created_at) VALUES (?,?,?,?,?,?)").run(uuid(), kind, h, ip, success ? 1 : 0, Date.now());
  if (success) app.db.prepare("DELETE FROM login_attempts WHERE kind=? AND identifier_hash=? AND success=0").run(kind, h);
};
export { randomDigits };
