import { uuid, hashPassword, verifyPassword, DUMMY_HASH, randomToken, sha256, hmac, safeEqual, randomDigits } from "../lib/crypto.js";
import { tx, now } from "../db.js";
import { bad, created, forbidden, unauthorized, HttpError } from "../lib/http.js";
import { str, normEmail, normMobile, normDob, checkPassword, parseAddress, aadhaarDigits } from "../lib/validate.js";
import { signToken, verifyToken, encrypt } from "../lib/crypto.js";
import { notify, secEvent, deliver, startSession, issueTokens, rotateRefresh, revokeUserSessions, requireUser, checkLockout, recordAttempt } from "../services/core.js";

const isoIn = (ms) => new Date(Date.now() + ms).toISOString();

export function accountSummary(app, u) {
  const contacts = app.db.prepare("SELECT kind,value,status,verified_at FROM user_contacts WHERE user_id=?").all(u.id);
  const find = (k) => contacts.find((c) => c.kind === k);
  const prof = app.db.prepare("SELECT preferred_language FROM user_profiles WHERE user_id=?").get(u.id);
  const addr = app.db.prepare("SELECT country,state,district,city_village,locality,pincode,address_line,latitude,longitude FROM user_addresses WHERE user_id=? AND is_primary=1").get(u.id);
  const id = app.db.prepare("SELECT status,last4 FROM identity_verifications WHERE user_id=?").get(u.id);
  return {
    id: u.id, account_no: u.account_no, full_name: u.full_name, dob: u.dob, account_status: u.account_status,
    preferred_language: prof?.preferred_language ?? null, address: addr ?? null, created_at: u.created_at,
    mobile: find("MOBILE") ? { value: find("MOBILE").value, status: find("MOBILE").status, verified_at: find("MOBILE").verified_at } : null,
    email: find("EMAIL") ? { value: find("EMAIL").value, status: find("EMAIL").status, verified_at: find("EMAIL").verified_at } : null,
    identity_status: id?.status ?? "NOT_PROVIDED",
  };
}

export function setPassword(app, userId, newPassword) {
  const hist = app.db.prepare("SELECT password_hash FROM password_history WHERE user_id=? ORDER BY created_at DESC LIMIT 5").all(userId);
  if (hist.some((h) => verifyPassword(newPassword, h.password_hash))) throw bad("Choose a password you have not used recently", "PASSWORD_REUSED");
  const h = hashPassword(newPassword);
  app.db.prepare("UPDATE user_credentials SET password_hash=?, password_changed_at=? WHERE user_id=?").run(h, now(), userId);
  app.db.prepare("INSERT INTO password_history (id,user_id,password_hash) VALUES (?,?,?)").run(uuid(), userId, h);
}

export function authRoutes(app, { add }) {
  const { db, config } = app;
  const auth = requireUser(app);

  // ---- Step 1: account creation. Always creates a USER; there is no way to ask for admin rights here.
  add("POST", "/api/v1/auth/register", (ctx) => {
    ctx.limiter("register", ctx.ip, 20, 3600e3);
    const b = ctx.body;
    const name = str(b.full_name, "Full name", { min: 2, max: 120 });
    const mobile = normMobile(b.mobile), email = normEmail(b.email);
    if (!mobile && !email) throw bad("Provide a mobile number or an email address", "VALIDATION");
    if (b.consent_privacy !== true) throw bad("You must accept the privacy terms to register", "CONSENT_REQUIRED");
    if (b.password !== b.confirm_password) throw bad("Passwords do not match", "VALIDATION");
    checkPassword(b.password, { mobile, email, name });
    const dob = normDob(b.dob);
    const addr = parseAddress(b);
    // Proofs come from the pre-verify steps (a code typed correctly within 10 minutes). Without one, the contact stays unverified.
    const proof = (kind, value) => {
      const p = verifyToken(b[kind.toLowerCase() + "_proof"], config.jwtSecret);
      return !!(value && p && p.k === kind && p.h === hmac(config.otpPepper, kind + ":" + value));
    };
    const aadhaar = b.aadhaar ? aadhaarDigits(b.aadhaar) : null;
    const mobileOk = proof("MOBILE", mobile), emailOk = proof("EMAIL", email), aadhaarOk = proof("AADHAAR", aadhaar);
    const lang = str(b.preferred_language, "Preferred language", { optional: true, max: 40 });
    const taken = (kind, v) => v && db.prepare("SELECT 1 FROM user_contacts WHERE kind=? AND value=?").get(kind, v);
    if (taken("MOBILE", mobile) || taken("EMAIL", email))
      throw new HttpError(409, "CANNOT_REGISTER", "These details cannot be used to create an account. If you already registered, sign in or reset your password.");
    const hash = hashPassword(b.password);
    const user = tx(db, () => {
      const id = uuid(), seq = db.prepare("SELECT COALESCE(MAX(seq),0)+1 n FROM users").get().n;
      db.prepare("INSERT INTO users (id,seq,account_no,full_name,dob) VALUES (?,?,?,?,?)").run(id, seq, "HC-USER-" + String(seq).padStart(6, "0"), name, dob);
      db.prepare("INSERT INTO user_credentials (user_id,password_hash) VALUES (?,?)").run(id, hash);
      db.prepare("INSERT INTO password_history (id,user_id,password_hash) VALUES (?,?,?)").run(uuid(), id, hash);
      db.prepare("INSERT INTO user_profiles (user_id,preferred_language,consent_privacy_at,consent_version) VALUES (?,?,?,?)").run(id, lang, now(), "2026-12");
      const contact = (kind, v, ok) => db.prepare("INSERT INTO user_contacts (id,user_id,kind,value,status,verified_at) VALUES (?,?,?,?,?,?)")
        .run(uuid(), id, kind, v, ok ? "VERIFIED" : "NOT_VERIFIED", ok ? now() : null);
      if (mobile) contact("MOBILE", mobile, mobileOk);
      if (email) contact("EMAIL", email, emailOk);
      if (aadhaar) db.prepare("INSERT INTO identity_verifications (id,user_id,encrypted_value,last4,status,simulated_confirmed_at) VALUES (?,?,?,?,'FORMAT_ACCEPTED',?)")
        .run(uuid(), id, encrypt(config.dataKey, Buffer.from(aadhaar)), aadhaar.slice(-4), aadhaarOk ? now() : null);
      db.prepare("INSERT INTO user_addresses (id,user_id,country,state,district,city_village,locality,pincode,address_line,latitude,longitude) VALUES (?,?,?,?,?,?,?,?,?,?,?)")
        .run(uuid(), id, addr.country, addr.state, addr.district, addr.city_village, addr.locality, addr.pincode, addr.address_line, addr.latitude, addr.longitude);
      db.prepare("INSERT INTO account_status_history (id,user_id,from_status,to_status,reason,actor_type) VALUES (?,?,?,?,?,?)").run(uuid(), id, null, "ACTIVE", "Registered", "USER");
      secEvent(app, "USER", id, "REGISTERED", null, ctx.ip);
      notify(app, id, "WELCOME", "Welcome to Healthcare Connect", "Verify your mobile and email, then choose the roles you want to serve.");
      return db.prepare("SELECT * FROM users WHERE id=?").get(id);
    });
    return created({ user: accountSummary(app, user), ...startSession(app, ctx, { subject: "USER", userId: user.id }) });
  });

  // ---- Codes for contacts typed on the registration form (no account yet). Returns a short-lived proof that register() checks.
  const pvHash = (kind, value) => hmac(config.otpPepper, kind + ":" + value);
  const pvNormalise = (kind, raw) => kind === "MOBILE" ? normMobile(raw, false) : kind === "EMAIL" ? normEmail(raw, false) : aadhaarDigits(raw);
  const pvKind = (k) => { const v = String(k || "").toUpperCase(); if (!["MOBILE", "EMAIL", "AADHAAR"].includes(v)) throw bad("Unknown verification type", "VALIDATION"); return v; };
  add("POST", "/api/v1/auth/pre-verify/send", (ctx) => {
    const kind = pvKind(ctx.body.kind), value = pvNormalise(kind, ctx.body.value);
    ctx.limiter("pv-send-ip", ctx.ip, 30, 3600e3); ctx.limiter("pv-send-val", pvHash(kind, value), config.otp.maxPerHour, 3600e3);
    const vh = pvHash(kind, value), last = db.prepare("SELECT created_at FROM preverify_codes WHERE kind=? AND value_hash=? ORDER BY created_at DESC LIMIT 1").get(kind, vh);
    if (kind !== "AADHAAR" && db.prepare("SELECT 1 FROM user_contacts WHERE kind=? AND value=?").get(kind, value))
      throw new HttpError(409, "ALREADY_REGISTERED", `This ${kind === "MOBILE" ? "mobile number" : "email"} already has an account. Sign in instead.`);
    if (last && Date.now() - Date.parse(last.created_at) < config.otp.resendCooldownMs) throw new HttpError(429, "RESEND_TOO_SOON", "Please wait a few seconds before requesting another code.");
    const id = uuid(), otp = randomDigits(6);
    const d = deliver(app, kind === "EMAIL" ? { channel: "EMAIL", to: value, subject: "Your Healthcare Connect code", body: `Your code: ${otp} (valid 10 minutes).` }
      : { channel: "SMS", to: kind === "MOBILE" ? value : "registered mobile", body: `Healthcare Connect ${kind === "AADHAAR" ? "identity simulation " : "verification "}code: ${otp}. Valid 10 minutes.` });
    db.prepare("INSERT INTO preverify_codes (id,kind,value_hash,otp_hash,expires_at) VALUES (?,?,?,?,?)").run(id, kind, vh, hmac(config.otpPepper, id + ":" + otp), isoIn(config.otp.ttlMs));
    return d.dev ? { sent: true, expires_in: config.otp.ttlMs / 1000, dev_only: { otp, note: "DEVELOPMENT ONLY" } } : { sent: true, expires_in: config.otp.ttlMs / 1000 };
  });
  add("POST", "/api/v1/auth/pre-verify/confirm", (ctx) => {
    const kind = pvKind(ctx.body.kind), value = pvNormalise(kind, ctx.body.value), otp = String(ctx.body.otp ?? "");
    ctx.limiter("pv-confirm-ip", ctx.ip, 60, 3600e3);
    const row = db.prepare("SELECT * FROM preverify_codes WHERE kind=? AND value_hash=? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1").get(kind, pvHash(kind, value));
    if (!row || row.expires_at < now()) throw bad("The code has expired. Request a new one.", "OTP_EXPIRED");
    if (row.attempts >= config.otp.maxAttempts) throw new HttpError(429, "OTP_ATTEMPTS", "Too many wrong attempts. Request a new code.");
    if (!/^\d{6}$/.test(otp) || !safeEqual(row.otp_hash, hmac(config.otpPepper, row.id + ":" + otp))) {
      db.prepare("UPDATE preverify_codes SET attempts=attempts+1 WHERE id=?").run(row.id);
      throw bad(`Incorrect code. ${config.otp.maxAttempts - row.attempts - 1} attempts left.`, "OTP_INCORRECT");
    }
    db.prepare("UPDATE preverify_codes SET consumed_at=? WHERE id=?").run(now(), row.id);
    return { verified: true, proof: signToken({ k: kind, h: pvHash(kind, value), exp: Date.now() + 10 * 60e3 }, config.jwtSecret) };
  });

  add("POST", "/api/v1/auth/login", (ctx) => {
    ctx.limiter("login-ip", ctx.ip, 30, 15 * 60e3);
    const ident = str(ctx.body.identifier, "Mobile or email", { max: 254 });
    const password = typeof ctx.body.password === "string" ? ctx.body.password : "";
    const isEmail = ident.includes("@");
    const norm = isEmail ? normEmail(ident) : normMobile(ident);
    const h = checkLockout(app, "USER", norm);
    const c = db.prepare("SELECT user_id FROM user_contacts WHERE kind=? AND value=?").get(isEmail ? "EMAIL" : "MOBILE", norm);
    const cred = c && db.prepare("SELECT password_hash FROM user_credentials WHERE user_id=?").get(c.user_id);
    const ok = verifyPassword(password, cred?.password_hash || DUMMY_HASH) && !!cred;   // same work whether or not the account exists
    if (!ok) { recordAttempt(app, "USER", h, ctx.ip, false); if (c) secEvent(app, "USER", c.user_id, "LOGIN_FAILED", null, ctx.ip); throw unauthorized("Incorrect mobile/email or password"); }
    const u = db.prepare("SELECT * FROM users WHERE id=? AND deleted_at IS NULL").get(c.user_id);
    if (!["ACTIVE", "PENDING_REVIEW"].includes(u.account_status)) {
      secEvent(app, "USER", u.id, "LOGIN_BLOCKED", { status: u.account_status }, ctx.ip);
      throw forbidden(`This account is ${u.account_status.toLowerCase()}. You can submit an appeal.`, "ACCOUNT_RESTRICTED");
    }
    recordAttempt(app, "USER", h, ctx.ip, true);
    secEvent(app, "USER", u.id, "LOGIN", { ua: ctx.ua }, ctx.ip);
    return { user: accountSummary(app, u), ...startSession(app, ctx, { subject: "USER", userId: u.id }) };
  });

  add("POST", "/api/v1/auth/logout", auth, (ctx) => {
    db.prepare("UPDATE user_sessions SET revoked_at=?, revoke_reason='LOGOUT' WHERE id=?").run(now(), ctx.session.id);
    db.prepare("UPDATE refresh_tokens SET revoked_at=? WHERE session_id=? AND revoked_at IS NULL").run(now(), ctx.session.id);
    ctx.setCookies.push("hc_rt=; Path=/api/v1/auth; HttpOnly; SameSite=Strict; Max-Age=0");
    return { ok: true };
  });

  add("POST", "/api/v1/auth/refresh", (ctx) => {
    ctx.limiter("refresh", ctx.ip, 60, 60e3);
    const { session, subId } = rotateRefresh(app, ctx, "USER");
    const u = db.prepare("SELECT * FROM users WHERE id=? AND deleted_at IS NULL").get(subId);
    if (!u || !["ACTIVE", "PENDING_REVIEW"].includes(u.account_status)) throw unauthorized("Session expired");
    return { user: accountSummary(app, u), active_profile_id: session.active_profile_id, ...issueTokens(app, ctx, "USER", session.id, u.id) };
  });

  // ---- Recovery. The response is identical whether or not the identifier belongs to an account.
  add("POST", "/api/v1/auth/forgot-password", (ctx) => {
    ctx.limiter("forgot-ip", ctx.ip, 10, 3600e3);
    const ident = str(ctx.body.identifier, "Mobile or email", { max: 254 });
    const isEmail = ident.includes("@");
    let norm; try { norm = isEmail ? normEmail(ident) : normMobile(ident); } catch { norm = null; }
    const generic = { ok: true, message: "If this matches a verified contact on an account, we have sent a reset code or link." };
    if (!norm) return generic;
    ctx.limiter("forgot-id", norm, config.resetToken.maxPerHour, 3600e3);
    const c = db.prepare("SELECT * FROM user_contacts WHERE kind=? AND value=? AND status='VERIFIED'").get(isEmail ? "EMAIL" : "MOBILE", norm);
    db.prepare("INSERT INTO account_recovery_events (id,subject_type,subject_id,stage,channel,ip) VALUES (?,?,?,?,?,?)").run(uuid(), "USER", c?.user_id ?? null, "REQUESTED", isEmail ? "EMAIL" : "MOBILE", ctx.ip);
    if (!c) return generic;                         // unverified contacts are not eligible recovery methods
    const secret = isEmail ? randomToken(32) : randomDigits(6);
    db.prepare("INSERT INTO password_reset_tokens (id,user_id,channel,token_hash,expires_at) VALUES (?,?,?,?,?)")
      .run(uuid(), c.user_id, isEmail ? "EMAIL" : "MOBILE", sha256(secret), isoIn(config.resetToken.ttlMs));
    const d = deliver(app, isEmail
      ? { channel: "EMAIL", to: norm, subject: "Reset your Healthcare Connect password", body: `Reset link (valid 10 minutes): ${config.appUrl}/reset-password?token=${secret}` }
      : { channel: "SMS", to: norm, body: `Healthcare Connect password reset code: ${secret}. Valid 10 minutes. Do not share it.` });
    return d.dev ? { ...generic, dev_only: { code_or_token: secret, note: "Shown because DEV_DELIVERY is on" } } : generic;
  });

  add("POST", "/api/v1/auth/reset-password", (ctx) => {
    ctx.limiter("reset-ip", ctx.ip, 20, 3600e3);
    const { token, identifier, new_password, confirm_password } = ctx.body;
    if (typeof token !== "string" || !token) throw bad("Reset code or token is required", "VALIDATION");
    if (new_password !== confirm_password) throw bad("Passwords do not match", "VALIDATION");
    const invalid = new HttpError(400, "INVALID_RESET", "This reset code or link is invalid or has expired");
    let row;
    if (identifier) {                                // mobile OTP: scoped to the account behind the identifier
      let norm; try { norm = identifier.includes("@") ? normEmail(identifier) : normMobile(identifier); } catch { throw invalid; }
      const c = db.prepare("SELECT user_id FROM user_contacts WHERE value=?").get(norm);
      if (!c) throw invalid;
      row = db.prepare("SELECT * FROM password_reset_tokens WHERE user_id=? AND used_at IS NULL AND expires_at>? ORDER BY created_at DESC LIMIT 1").get(c.user_id, now());
      if (!row) throw invalid;
      if (row.attempts >= config.resetToken.maxAttempts) throw new HttpError(429, "TOO_MANY_ATTEMPTS", "Too many attempts. Request a new code.");
      if (!safeEqual(row.token_hash, sha256(token))) {
        db.prepare("UPDATE password_reset_tokens SET attempts=attempts+1 WHERE id=?").run(row.id); throw invalid;
      }
    } else {                                         // email link: 256-bit random token
      row = db.prepare("SELECT * FROM password_reset_tokens WHERE token_hash=? AND used_at IS NULL AND expires_at>?").get(sha256(token), now());
      if (!row) throw invalid;
    }
    const u = db.prepare("SELECT * FROM users WHERE id=?").get(row.user_id);
    checkPassword(new_password, {
      mobile: db.prepare("SELECT value FROM user_contacts WHERE user_id=? AND kind='MOBILE'").get(u.id)?.value,
      email: db.prepare("SELECT value FROM user_contacts WHERE user_id=? AND kind='EMAIL'").get(u.id)?.value, name: u.full_name });
    tx(db, () => {
      setPassword(app, u.id, new_password);
      db.prepare("UPDATE password_reset_tokens SET used_at=? WHERE user_id=? AND used_at IS NULL").run(now(), u.id);   // single use, all siblings too
      revokeUserSessions(app, u.id, "PASSWORD_RESET");
      secEvent(app, "USER", u.id, "PASSWORD_RESET", null, ctx.ip);
      db.prepare("INSERT INTO account_recovery_events (id,subject_type,subject_id,stage,channel,ip) VALUES (?,?,?,?,?,?)").run(uuid(), "USER", u.id, "COMPLETED", row.channel, ctx.ip);
      notify(app, u.id, "SECURITY", "Your password was changed", "If this was not you, contact support immediately.");
    });
    return { ok: true, message: "Password updated. Please sign in again." };
  });

  // Appeals work for restricted accounts, so they authenticate with credentials instead of a session.
  add("POST", "/api/v1/auth/appeal", (ctx) => {
    ctx.limiter("appeal", ctx.ip, 5, 3600e3);
    const ident = str(ctx.body.identifier, "Mobile or email", { max: 254 }), message = str(ctx.body.message, "Message", { min: 10, max: 2000 });
    const isEmail = ident.includes("@"), norm = isEmail ? normEmail(ident) : normMobile(ident);
    const h = checkLockout(app, "USER", norm);
    const c = db.prepare("SELECT user_id FROM user_contacts WHERE kind=? AND value=?").get(isEmail ? "EMAIL" : "MOBILE", norm);
    const cred = c && db.prepare("SELECT password_hash FROM user_credentials WHERE user_id=?").get(c.user_id);
    if (!(verifyPassword(String(ctx.body.password || ""), cred?.password_hash || DUMMY_HASH) && cred)) { recordAttempt(app, "USER", h, ctx.ip, false); throw unauthorized("Incorrect mobile/email or password"); }
    db.prepare("INSERT INTO appeals (id,user_id,message) VALUES (?,?,?)").run(uuid(), c.user_id, message);
    return created({ ok: true, message: "Your appeal was submitted for review." });
  });
}
