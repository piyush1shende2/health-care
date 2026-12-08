import fs from "node:fs";
import path from "node:path";
import { uuid, hmac, randomToken, sha256, randomDigits, safeEqual, encrypt, decrypt } from "../lib/crypto.js";
import { tx, now } from "../db.js";
import { bad, created, notFound, HttpError } from "../lib/http.js";
import { normMobile, normEmail, aadhaarDigits, maskAadhaar, str } from "../lib/validate.js";
import { deliver, secEvent, notify, requireUser } from "../services/core.js";

const isoIn = (ms) => new Date(Date.now() + ms).toISOString();
export const IDENTITY_NOTICE = "12-digit format accepted – Official identity verification not performed.";

export function verificationStatus(app, userId) {
  const c = (k) => app.db.prepare("SELECT value,status,verified_at FROM user_contacts WHERE user_id=? AND kind=?").get(userId, k) || { status: "NOT_VERIFIED", value: null };
  const id = app.db.prepare("SELECT status,last4,updated_at,simulated_confirmed_at FROM identity_verifications WHERE user_id=?").get(userId);
  return {
    mobile: c("MOBILE"), email: c("EMAIL"),
    identity: { type: "AADHAAR", status: id?.status || "NOT_PROVIDED", masked: maskAadhaar(id?.last4), updated_at: id?.updated_at ?? null,
      simulated_otp_confirmed: !!id?.simulated_confirmed_at,
      notice: id?.status === "FORMAT_ACCEPTED" ? (id.simulated_confirmed_at ? IDENTITY_NOTICE + " (Simulation: one-time code confirmed.)" : IDENTITY_NOTICE) : undefined },
  };
}

const MAGIC = [["application/pdf", [0x25, 0x50, 0x44, 0x46]], ["image/jpeg", [0xff, 0xd8, 0xff]], ["image/png", [0x89, 0x50, 0x4e, 0x47]]];

export function verifyRoutes(app, { add }) {
  const { db, config } = app;
  const auth = requireUser(app);
  const otpHash = (id, otp) => hmac(config.otpPepper, id + ":" + otp);

  // ---- Mobile OTP
  add("POST", "/api/v1/verification/mobile/send-otp", auth, (ctx) => {
    const mobile = normMobile(ctx.body.mobile, false);
    ctx.limiter("otp-send-ip", ctx.ip, 20, 3600e3);
    const last = db.prepare("SELECT created_at FROM mobile_verifications WHERE user_id=? AND mobile=? ORDER BY created_at DESC LIMIT 1").get(ctx.user.id, mobile);
    if (last && Date.now() - Date.parse(last.created_at) < config.otp.resendCooldownMs)
      throw new HttpError(429, "RESEND_TOO_SOON", `Please wait ${Math.ceil(config.otp.resendCooldownMs / 1000)} seconds before requesting another code.`);
    const hour = db.prepare("SELECT COUNT(*) n FROM mobile_verifications WHERE user_id=? AND created_at>?").get(ctx.user.id, isoIn(-3600e3)).n;
    if (hour >= config.otp.maxPerHour) throw new HttpError(429, "RESEND_LIMIT", "Resend limit reached. Try again later.");
    const owner = db.prepare("SELECT user_id FROM user_contacts WHERE kind='MOBILE' AND value=?").get(mobile);
    const generic = { sent: true, expires_in: config.otp.ttlMs / 1000 };
    if (owner && owner.user_id !== ctx.user.id) return generic;     // never reveal that the number belongs to someone else
    const id = uuid(), otp = randomDigits(6);
    const d = deliver(app, { channel: "SMS", to: mobile, body: `Healthcare Connect verification code: ${otp}. Valid 10 minutes. Do not share it.` });
    db.prepare("INSERT INTO mobile_verifications (id,user_id,mobile,otp_hash,expires_at) VALUES (?,?,?,?,?)").run(id, ctx.user.id, mobile, otpHash(id, otp), isoIn(config.otp.ttlMs));
    if (owner) db.prepare("UPDATE user_contacts SET status='OTP_SENT' WHERE user_id=? AND kind='MOBILE' AND status!='VERIFIED'").run(ctx.user.id);
    return d.dev ? { ...generic, dev_only: { otp, note: "DEVELOPMENT ONLY: shown because DEV_DELIVERY is on. Never enabled in production." } } : generic;
  });

  add("POST", "/api/v1/verification/mobile/verify-otp", auth, (ctx) => {
    const mobile = normMobile(ctx.body.mobile, false), otp = String(ctx.body.otp ?? "");
    if (!/^\d{6}$/.test(otp)) throw bad("Enter the 6-digit code", "VALIDATION");
    const row = db.prepare("SELECT * FROM mobile_verifications WHERE user_id=? AND mobile=? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1").get(ctx.user.id, mobile);
    if (!row || row.expires_at < now()) throw bad("The code has expired. Request a new one.", "OTP_EXPIRED");
    if (row.attempts >= config.otp.maxAttempts) {
      db.prepare("UPDATE user_contacts SET status='FAILED' WHERE user_id=? AND kind='MOBILE' AND value=? AND status!='VERIFIED'").run(ctx.user.id, mobile);
      throw new HttpError(429, "OTP_ATTEMPTS", "Too many wrong attempts. Request a new code.");
    }
    if (!safeEqual(row.otp_hash, otpHash(row.id, otp))) {
      db.prepare("UPDATE mobile_verifications SET attempts=attempts+1 WHERE id=?").run(row.id);
      throw bad(`Incorrect code. ${config.otp.maxAttempts - row.attempts - 1} attempts left.`, "OTP_INCORRECT");
    }
    tx(db, () => {
      db.prepare("UPDATE mobile_verifications SET consumed_at=? WHERE id=?").run(now(), row.id);
      const mine = db.prepare("SELECT id,value FROM user_contacts WHERE user_id=? AND kind='MOBILE'").get(ctx.user.id);
      try {
        if (!mine) db.prepare("INSERT INTO user_contacts (id,user_id,kind,value,status,verified_at) VALUES (?,?,'MOBILE',?,'VERIFIED',?)").run(uuid(), ctx.user.id, mobile, now());
        else db.prepare("UPDATE user_contacts SET value=?, status='VERIFIED', verified_at=? WHERE id=?").run(mobile, now(), mine.id);
      } catch { throw new HttpError(409, "CONTACT_IN_USE", "This number cannot be used."); }
      secEvent(app, "USER", ctx.user.id, mine && mine.value !== mobile ? "MOBILE_CHANGED" : "MOBILE_VERIFIED", null, ctx.ip);
    });
    return { verified: true, verified_at: now() };
  });

  // ---- Email verification (single-use link token)
  add("POST", "/api/v1/verification/email/send", auth, (ctx) => {
    const email = normEmail(ctx.body.email, false);
    ctx.limiter("email-send-ip", ctx.ip, 20, 3600e3);
    const hour = db.prepare("SELECT COUNT(*) n FROM email_verifications WHERE user_id=? AND created_at>?").get(ctx.user.id, isoIn(-3600e3)).n;
    if (hour >= config.emailToken.maxPerHour) throw new HttpError(429, "RESEND_LIMIT", "Resend limit reached. Try again later.");
    const generic = { sent: true };
    const owner = db.prepare("SELECT user_id FROM user_contacts WHERE kind='EMAIL' AND value=?").get(email);
    if (owner && owner.user_id !== ctx.user.id) return generic;
    const token = randomToken(32), otp = randomDigits(6), eid = uuid();
    const d = deliver(app, { channel: "EMAIL", to: email, subject: "Verify your email for Healthcare Connect", body: `Your code: ${otp} (valid 10 minutes). Or open: ${config.appUrl}/verify-email?token=${token}` });
    db.prepare("UPDATE email_verifications SET consumed_at=? WHERE user_id=? AND consumed_at IS NULL").run(now(), ctx.user.id);  // older codes/links stop working
    db.prepare("INSERT INTO email_verifications (id,user_id,email,token_hash,otp_hash,expires_at) VALUES (?,?,?,?,?,?)").run(eid, ctx.user.id, email, sha256(token), otpHash(eid, otp), isoIn(config.emailToken.ttlMs));
    if (owner) db.prepare("UPDATE user_contacts SET status='NOT_VERIFIED' WHERE user_id=? AND kind='EMAIL' AND status='FAILED'").run(ctx.user.id);
    return d.dev ? { ...generic, dev_only: { token, otp, note: "DEVELOPMENT ONLY: shown because DEV_DELIVERY is on." } } : generic;
  });

  add("POST", "/api/v1/verification/email/verify", (ctx) => {
    ctx.limiter("email-verify", ctx.ip, 30, 3600e3);
    const token = str(ctx.body.token, "Token", { max: 200 });
    const row = db.prepare("SELECT * FROM email_verifications WHERE token_hash=?").get(sha256(token));
    if (!row || row.consumed_at || row.expires_at < now()) throw bad("This verification link is invalid or has expired. Request a new one.", "INVALID_TOKEN");
    applyEmail(row, ctx.ip);
    return { verified: true };
  });
  function applyEmail(row, ip) {
    tx(db, () => {
      db.prepare("UPDATE email_verifications SET consumed_at=? WHERE id=?").run(now(), row.id);
      const mine = db.prepare("SELECT id FROM user_contacts WHERE user_id=? AND kind='EMAIL'").get(row.user_id);
      try {
        if (!mine) db.prepare("INSERT INTO user_contacts (id,user_id,kind,value,status,verified_at) VALUES (?,?,'EMAIL',?,'VERIFIED',?)").run(uuid(), row.user_id, row.email, now());
        else db.prepare("UPDATE user_contacts SET value=?, status='VERIFIED', verified_at=? WHERE id=?").run(row.email, now(), mine.id);
      } catch { throw new HttpError(409, "CONTACT_IN_USE", "This email cannot be used."); }
      secEvent(app, "USER", row.user_id, "EMAIL_VERIFIED", null, ip);
    });
  }
  add("POST", "/api/v1/verification/email/verify-otp", auth, (ctx) => {
    const otp = String(ctx.body.otp ?? "");
    if (!/^\d{6}$/.test(otp)) throw bad("Enter the 6-digit code", "VALIDATION");
    const row = db.prepare("SELECT * FROM email_verifications WHERE user_id=? AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1").get(ctx.user.id);
    if (!row || row.expires_at < now()) throw bad("The code has expired. Request a new one.", "OTP_EXPIRED");
    if (row.attempts >= config.otp.maxAttempts) throw new HttpError(429, "OTP_ATTEMPTS", "Too many wrong attempts. Request a new code.");
    if (!safeEqual(row.otp_hash || "", otpHash(row.id, otp))) {
      db.prepare("UPDATE email_verifications SET attempts=attempts+1 WHERE id=?").run(row.id);
      throw bad(`Incorrect code. ${config.otp.maxAttempts - row.attempts - 1} attempts left.`, "OTP_INCORRECT");
    }
    applyEmail(row, ctx.ip);
    return { verified: true };
  });

  // ---- Identity (Aadhaar FORMAT check only; no official verification exists in this build)
  add("POST", "/api/v1/verification/identity/submit", auth, (ctx) => {
    ctx.limiter("identity", ctx.user.id, 10, 3600e3);
    const digits = aadhaarDigits(ctx.body.aadhaar);
    const blob = encrypt(config.dataKey, Buffer.from(digits));
    const ex = db.prepare("SELECT id FROM identity_verifications WHERE user_id=?").get(ctx.user.id);
    if (ex) db.prepare("UPDATE identity_verifications SET encrypted_value=?, last4=?, status='FORMAT_ACCEPTED', updated_at=? WHERE id=?").run(blob, digits.slice(-4), now(), ex.id);
    else db.prepare("INSERT INTO identity_verifications (id,user_id,encrypted_value,last4,status) VALUES (?,?,?,?,'FORMAT_ACCEPTED')").run(uuid(), ctx.user.id, blob, digits.slice(-4));
    secEvent(app, "USER", ctx.user.id, "IDENTITY_FORMAT_ACCEPTED", null, ctx.ip);   // value itself is never logged
    return verificationStatus(app, ctx.user.id).identity;
  });
  // SIMULATION: a one-time code proves the person holds the mobile on this account. It is NOT UIDAI authentication.
  add("POST", "/api/v1/verification/identity/send-otp", auth, (ctx) => {
    const idv = db.prepare("SELECT status FROM identity_verifications WHERE user_id=?").get(ctx.user.id);
    if (!idv || idv.status === "NOT_PROVIDED") throw bad("Enter the 12-digit number first", "VALIDATION");
    const last = db.prepare("SELECT created_at FROM mobile_verifications WHERE user_id=? AND mobile='AADHAAR' ORDER BY created_at DESC LIMIT 1").get(ctx.user.id);
    if (last && Date.now() - Date.parse(last.created_at) < config.otp.resendCooldownMs) throw new HttpError(429, "RESEND_TOO_SOON", "Please wait a few seconds before requesting another code.");
    const id = uuid(), otp = randomDigits(6);
    const d = deliver(app, { channel: "SMS", to: "registered mobile", body: `Healthcare Connect identity simulation code: ${otp}. Valid 10 minutes.` });
    db.prepare("INSERT INTO mobile_verifications (id,user_id,mobile,otp_hash,expires_at) VALUES (?,?,'AADHAAR',?,?)").run(id, ctx.user.id, otpHash(id, otp), isoIn(config.otp.ttlMs));
    return d.dev ? { sent: true, dev_only: { otp, note: "DEVELOPMENT ONLY" } } : { sent: true };
  });
  add("POST", "/api/v1/verification/identity/verify-otp", auth, (ctx) => {
    const otp = String(ctx.body.otp ?? "");
    const row = db.prepare("SELECT * FROM mobile_verifications WHERE user_id=? AND mobile='AADHAAR' AND consumed_at IS NULL ORDER BY created_at DESC LIMIT 1").get(ctx.user.id);
    if (!row || row.expires_at < now()) throw bad("The code has expired. Request a new one.", "OTP_EXPIRED");
    if (row.attempts >= config.otp.maxAttempts) throw new HttpError(429, "OTP_ATTEMPTS", "Too many wrong attempts. Request a new code.");
    if (!/^\d{6}$/.test(otp) || !safeEqual(row.otp_hash, otpHash(row.id, otp))) {
      db.prepare("UPDATE mobile_verifications SET attempts=attempts+1 WHERE id=?").run(row.id);
      throw bad(`Incorrect code. ${config.otp.maxAttempts - row.attempts - 1} attempts left.`, "OTP_INCORRECT");
    }
    db.prepare("UPDATE mobile_verifications SET consumed_at=? WHERE id=?").run(now(), row.id);
    db.prepare("UPDATE identity_verifications SET simulated_confirmed_at=?, updated_at=? WHERE user_id=?").run(now(), now(), ctx.user.id);
    return verificationStatus(app, ctx.user.id).identity;     // status deliberately stays FORMAT_ACCEPTED
  });
  add("POST", "/api/v1/verification/identity/remove", auth, (ctx) => {
    db.prepare("UPDATE identity_verifications SET encrypted_value=NULL, last4=NULL, simulated_confirmed_at=NULL, status='NOT_PROVIDED', updated_at=? WHERE user_id=?").run(now(), ctx.user.id);
    secEvent(app, "USER", ctx.user.id, "IDENTITY_REMOVED", null, ctx.ip);
    return verificationStatus(app, ctx.user.id).identity;
  });
  add("GET", "/api/v1/verification/status", auth, (ctx) => verificationStatus(app, ctx.user.id));

  // ---- Documents (encrypted at rest, never served statically)
  add("POST", "/api/v1/users/me/documents", auth, (ctx) => {
    ctx.limiter("upload", ctx.user.id, 30, 3600e3);
    const label = str(ctx.body.label, "Document label", { max: 120 }), name = str(ctx.body.filename, "File name", { max: 200, optional: true });
    const buf = Buffer.from(String(ctx.body.data_base64 || ""), "base64");
    if (!buf.length) throw bad("No file data received", "VALIDATION");
    if (buf.length > config.maxUploadBytes) throw new HttpError(413, "TOO_LARGE", "File is larger than 5 MB");
    const mime = MAGIC.find(([, m]) => m.every((b, i) => buf[i] === b))?.[0];
    if (!mime) throw bad("Only PDF, JPEG or PNG files are accepted", "UNSUPPORTED_FILE");
    let aid = null;
    if (ctx.body.assignment_id) {
      aid = db.prepare("SELECT id FROM user_role_assignments WHERE id=? AND user_id=? AND deleted_at IS NULL").get(ctx.body.assignment_id, ctx.user.id)?.id;
      if (!aid) throw notFound("Profile not found");
    }
    const key = randomToken(24), id = uuid();
    fs.mkdirSync(config.storageDir, { recursive: true });
    fs.writeFileSync(path.join(config.storageDir, key), encrypt(config.dataKey, buf), { mode: 0o600 });
    db.prepare("INSERT INTO verification_documents (id,user_id,assignment_id,label,original_name,mime,size,storage_key,sha256) VALUES (?,?,?,?,?,?,?,?,?)")
      .run(id, ctx.user.id, aid, label, name?.replace(/[^\w.\- ]/g, "_") ?? null, mime, buf.length, key, sha256(buf));
    return created({ id, label, mime, size: buf.length });
  });
  add("GET", "/api/v1/users/me/documents", auth, (ctx) => ({
    documents: db.prepare("SELECT id,assignment_id,label,original_name,mime,size,uploaded_at FROM verification_documents WHERE user_id=? AND deleted_at IS NULL ORDER BY uploaded_at DESC").all(ctx.user.id) }));
  add("GET", "/api/v1/users/me/documents/{id}/download", auth, (ctx) => {
    const d = db.prepare("SELECT * FROM verification_documents WHERE id=? AND user_id=? AND deleted_at IS NULL").get(ctx.params.id, ctx.user.id);
    if (!d) throw notFound("Document not found");
    return { filename: d.original_name, mime: d.mime, data_base64: readDoc(app, d).toString("base64") };
  });
  add("DELETE", "/api/v1/users/me/documents/{id}", auth, (ctx) => {
    const d = db.prepare("SELECT * FROM verification_documents WHERE id=? AND user_id=? AND deleted_at IS NULL").get(ctx.params.id, ctx.user.id);
    if (!d) throw notFound("Document not found");
    db.prepare("UPDATE verification_documents SET deleted_at=? WHERE id=?").run(now(), d.id);
    try { fs.rmSync(path.join(config.storageDir, d.storage_key)); } catch { /* already gone */ }
    return { ok: true };
  });
  void notify;
}

export function readDoc(app, d) {
  return decrypt(app.config.dataKey, fs.readFileSync(path.join(app.config.storageDir, d.storage_key)));
}
