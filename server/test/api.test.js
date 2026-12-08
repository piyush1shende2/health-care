import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.js";
import { totp, sha256 } from "../lib/crypto.js";
import { verifyAuditChain } from "../services/core.js";

const ADMIN = { email: "root@example.test", password: "Str0ng!Passw0rd#x" };
const { app, server } = createApp({ dbPath: ":memory:", rateLimit: false, devDelivery: true, storageDir: fs.mkdtempSync(path.join(os.tmpdir(), "hc-")),
  mfaRequired: true, superAdminEmail: ADMIN.email, superAdminPassword: ADMIN.password, otp: { ttlMs: 300000, maxAttempts: 3, resendCooldownMs: 0, maxPerHour: 50 } });
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/api/v1`;

async function call(method, url, { body, token, cookie, headers } = {}) {
  const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect",
    ...(token ? { Authorization: "Bearer " + token } : {}), ...(cookie ? { Cookie: cookie } : {}), ...headers }, body: body && method !== "GET" ? JSON.stringify(body) : undefined });
  const json = await res.json().catch(() => ({}));
  const sc = res.headers.getSetCookie?.().map((c) => c.split(";")[0]).join("; ");
  return { status: res.status, json, cookie: sc };
}
const PW = "Tr1cky!Pass#2026";
let n = 0;
async function newUser(extra = {}) {
  n++;
  const body = { full_name: `Test Person ${n}`, mobile: `98765${String(10000 + n)}`, email: `person${n}@example.test`, password: PW, confirm_password: PW,
    dob: "1990-05-01", preferred_language: "English", country: "India", state: "Maharashtra", district: "Nagpur", city_village: "Nagpur", consent_privacy: true, ...extra };
  const r = await call("POST", "/auth/register", { body });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  return { token: r.json.access_token, user: r.json.user, mobile: "+91" + body.mobile, email: body.email, cookie: r.cookie, id: r.json.user.id };
}
const role = (slug) => app.db.prepare("SELECT id FROM roles WHERE slug=?").get(slug).id;
async function adminLogin() {
  let r = await call("POST", "/admin/auth/login", { body: { identifier: ADMIN.email, password: ADMIN.password } });
  if (r.json.mfa_enrollment_required) {
    const s = await call("POST", "/admin/auth/mfa/setup", { body: { enrollment_token: r.json.enrollment_token } });
    adminLogin.secret = s.json.secret;
    r = await call("POST", "/admin/auth/mfa/enable", { body: { enrollment_token: r.json.enrollment_token, code: totp(s.json.secret) } });
    return r.json.access_token;
  }
  r = await call("POST", "/admin/auth/login", { body: { identifier: ADMIN.email, password: ADMIN.password, mfa_code: totp(adminLogin.secret) } });
  assert.equal(r.status, 200, JSON.stringify(r.json));
  return r.json.access_token;
}
const tiny = Buffer.concat([Buffer.from("%PDF-1.4\n"), Buffer.alloc(50, 65)]).toString("base64");
async function submitProfile(u, slug, data, docs = []) {
  const p = await call("POST", "/users/me/profiles", { token: u.token, body: { role_id: role(slug) } });
  assert.equal(p.status, 201, JSON.stringify(p.json));
  for (const label of docs) assert.equal((await call("POST", "/users/me/documents", { token: u.token, body: { label, filename: "x.pdf", data_base64: tiny, assignment_id: p.json.id } })).status, 201);
  assert.equal((await call("PATCH", `/users/me/profiles/${p.json.id}`, { token: u.token, body: { data } })).status, 200);
  const s = await call("POST", `/users/me/profiles/${p.json.id}/submit`, { token: u.token });
  return { id: p.json.id, submit: s };
}
const DOCTOR = { qualification: "MBBS", specialisation: "General", registration_number: "MMC-1", registration_council: "MMC", experience_years: 5, workplace: "Clinic" };
const DOCTOR_DOCS = ["Medical registration certificate", "Degree certificate", "Government photo ID"];

let admin;
test.before(async () => { admin = await adminLogin(); });
test.after(() => server.close());

test("1,3 new user registers and gets exactly one account id", async () => {
  const u = await newUser();
  assert.match(u.user.account_no, /^HC-USER-\d{6}$/);
  const dup = await call("POST", "/auth/register", { body: { full_name: "Dup", mobile: u.mobile.slice(3), password: PW, confirm_password: PW, consent_privacy: true } });
  assert.equal(dup.status, 409);   // same person cannot create a second account with the same mobile
  assert.equal((await call("POST", "/auth/register", { body: { full_name: "X Y", email: "no@example.test", password: PW, confirm_password: PW } })).status, 400); // consent required
  assert.equal((await call("POST", "/auth/register", { body: { full_name: "X Y", email: "w@example.test", password: "weak", confirm_password: "weak", consent_privacy: true } })).json.error.code, "WEAK_PASSWORD");
});

test("2,4,23 multiple roles -> one profile each, no duplicates", async () => {
  const u = await newUser();
  const ids = ["patient", "general-physician", "medical-student", "organ-donor"].map(role);
  const r = await call("POST", "/users/me/roles", { token: u.token, body: { role_ids: ids } });
  assert.equal(r.status, 201); assert.equal(r.json.profiles.length, 4);
  await call("POST", "/users/me/roles", { token: u.token, body: { role_ids: ids } });   // repeat = idempotent
  const list = await call("GET", "/users/me/profiles", { token: u.token });
  assert.equal(list.json.profiles.length, 4);
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM users WHERE id=?").get(u.id).n, 1);
  // role-specific onboarding: patient has no credential documents, doctor does
  const p = list.json.profiles;
  assert.deepEqual(p.find((x) => x.role.slug === "patient").role.required_documents, []);
  assert.ok(p.find((x) => x.role.slug === "general-physician").role.required_documents.length >= 3);
  assert.equal(p.find((x) => x.role.slug === "organ-donor").role.required_documents.length, 0);
});

test("5 mobile OTP: wrong, right, expiry/attempt limits, no fake success", async () => {
  const u = await newUser();
  const s = await call("POST", "/verification/mobile/send-otp", { token: u.token, body: { mobile: u.mobile } });
  assert.equal(s.status, 200); const otp = s.json.dev_only.otp;
  const wrong = otp === "000000" ? "111111" : "000000";
  assert.equal((await call("POST", "/verification/mobile/verify-otp", { token: u.token, body: { mobile: u.mobile, otp: wrong } })).json.error.code, "OTP_INCORRECT");
  assert.equal((await call("GET", "/verification/status", { token: u.token })).json.mobile.status, "OTP_SENT");
  const ok = await call("POST", "/verification/mobile/verify-otp", { token: u.token, body: { mobile: u.mobile, otp } });
  assert.equal(ok.status, 200);
  assert.equal((await call("GET", "/verification/status", { token: u.token })).json.mobile.status, "VERIFIED");
  assert.equal((await call("POST", "/verification/mobile/verify-otp", { token: u.token, body: { mobile: u.mobile, otp } })).status, 400); // single use
  const u2 = await newUser(); // attempt limit (3 in test config)
  await call("POST", "/verification/mobile/send-otp", { token: u2.token, body: { mobile: u2.mobile } });
  for (let i = 0; i < 3; i++) await call("POST", "/verification/mobile/verify-otp", { token: u2.token, body: { mobile: u2.mobile, otp: "123456" } });
  assert.equal((await call("POST", "/verification/mobile/verify-otp", { token: u2.token, body: { mobile: u2.mobile, otp: "123456" } })).status, 429);
  // stored hashed, never plaintext
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM mobile_verifications WHERE otp_hash=?").get(otp).n, 0);
});

test("6 email verification is single-use and tokens are hashed", async () => {
  const u = await newUser();
  const s = await call("POST", "/verification/email/send", { token: u.token, body: { email: u.email } });
  const token = s.json.dev_only.token;
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM email_verifications WHERE token_hash=?").get(token).n, 0);
  assert.equal((await call("POST", "/verification/email/verify", { body: { token: "bogus" } })).status, 400);
  assert.equal((await call("POST", "/verification/email/verify", { body: { token } })).status, 200);
  assert.equal((await call("GET", "/verification/status", { token: u.token })).json.email.status, "VERIFIED");
  assert.equal((await call("POST", "/verification/email/verify", { body: { token } })).status, 400);
});

test("7,8 Aadhaar: exactly 12 digits, masked, never called verified", async () => {
  const u = await newUser();
  for (const bad of ["12345678901", "1234567890123", "12345678901a", "abcdefghijkl", "", "1234-5678-9012"])
    assert.equal((await call("POST", "/verification/identity/submit", { token: u.token, body: { aadhaar: bad } })).status, 400, bad);
  const ok = await call("POST", "/verification/identity/submit", { token: u.token, body: { aadhaar: "2345 6789 1234" } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.status, "FORMAT_ACCEPTED"); assert.equal(ok.json.masked, "XXXX XXXX 1234");
  assert.match(ok.json.notice, /Official identity verification not performed/);
  assert.ok(!JSON.stringify((await call("GET", "/users/me", { token: u.token })).json).includes("234567891234"));
  const raw = app.db.prepare("SELECT encrypted_value v FROM identity_verifications WHERE user_id=?").get(u.id).v;
  assert.ok(!Buffer.from(raw).toString("latin1").includes("234567891234"));   // encrypted at rest
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM security_events WHERE detail LIKE '%2345%'").get().n, 0);
  const st = (await call("GET", "/verification/status", { token: u.token })).json.identity.status;
  assert.notEqual(st, "VERIFIED_BY_AUTHORISED_PROCESS");
});

test("9,10,11,12 add role later; pending doctor blocked; approved doctor allowed; patient survives frozen doctor", async () => {
  const u = await newUser();
  const pat = await submitProfile(u, "patient", {});
  assert.equal(pat.submit.json.status, "APPROVED");           // no verification needed
  const incomplete = await call("POST", "/users/me/profiles", { token: u.token, body: { role_id: role("general-physician") } });
  assert.equal((await call("POST", `/users/me/profiles/${incomplete.json.id}/submit`, { token: u.token })).json.error.code, "INCOMPLETE");
  const doc = await submitProfile(u, "specialist-doctor", DOCTOR, DOCTOR_DOCS);
  assert.equal(doc.submit.json.status, "PENDING_VERIFICATION");
  // 10: pending doctor cannot use clinical features nor switch to the profile
  const blocked = await call("POST", `/profiles/${doc.id}/actions/clinical.prescribe`, { token: u.token });
  assert.equal(blocked.status, 403); assert.equal(blocked.json.error.code, "PROFILE_PENDING_VERIFICATION");
  assert.equal((await call("POST", `/users/me/profiles/${doc.id}/switch`, { token: u.token })).status, 403);
  // 13: admin approves
  assert.equal((await call("POST", `/admin/profiles/${doc.id}/approve`, { token: admin, body: { reason: "Council registration checked" } })).status, 200);
  // 11
  assert.equal((await call("POST", `/profiles/${doc.id}/actions/clinical.prescribe`, { token: u.token })).status, 200);
  assert.equal((await call("POST", `/users/me/profiles/${doc.id}/switch`, { token: u.token })).status, 200);
  // 12: freeze only the doctor profile
  assert.equal((await call("POST", `/admin/profiles/${doc.id}/freeze`, { token: admin, body: { reason: "Complaint under review" } })).status, 200);
  assert.equal((await call("POST", `/profiles/${doc.id}/actions/clinical.prescribe`, { token: u.token })).status, 403);   // 21 direct API call
  assert.equal((await call("POST", `/profiles/${pat.id}/actions/patient.records.own`, { token: u.token })).status, 200);
  assert.equal((await call("GET", "/users/me", { token: u.token })).status, 200);
  // restore returns to APPROVED
  const rest = await call("POST", `/admin/profiles/${doc.id}/restore`, { token: admin, body: { reason: "Review closed" } });
  assert.equal(rest.json.status, "APPROVED");
  // deny a single permission only
  await call("POST", `/admin/profiles/${doc.id}/deny-permission`, { token: admin, body: { permission: "clinical.prescribe", reason: "Awaiting renewed licence" } });
  assert.equal((await call("POST", `/profiles/${doc.id}/actions/clinical.prescribe`, { token: u.token })).status, 403);
  assert.equal((await call("POST", `/profiles/${doc.id}/actions/clinical.consult`, { token: u.token })).status, 200);
  // 24 notifications
  const notes = (await call("GET", "/users/me/notifications", { token: u.token })).json.notifications.map((x) => x.title).join("|");
  assert.match(notes, /approved/i); assert.match(notes, /frozen/i);
});

test("13 reject, request documents, resubmit flow with reasons required", async () => {
  const u = await newUser();
  const doc = await submitProfile(u, "nurse", { qualification: "BSc Nursing", registration_number: "N1", registration_body: "INC", experience_years: 2 }, ["Registration or licence certificate", "Qualification certificate", "Government photo ID"]);
  assert.equal((await call("POST", `/admin/profiles/${doc.id}/reject`, { token: admin, body: {} })).status, 400);   // reason mandatory
  const rd = await call("POST", `/admin/profiles/${doc.id}/request-documents`, { token: admin, body: { reason: "Photo ID is unreadable" } });
  assert.equal(rd.json.status, "DRAFT"); assert.equal(rd.json.admin_note, "Photo ID is unreadable");
  assert.equal((await call("POST", `/users/me/profiles/${doc.id}/submit`, { token: u.token })).json.status, "PENDING_VERIFICATION");
  const rj = await call("POST", `/admin/profiles/${doc.id}/reject`, { token: admin, body: { reason: "Registration not found" } });
  assert.equal(rj.json.status, "REJECTED"); assert.equal(rj.json.verification_status, "FAILED");
  assert.equal((await call("POST", `/admin/profiles/${doc.id}/freeze`, { token: admin, body: { reason: "x y z w" } })).status, 409);  // invalid transition
});

test("14,15 freeze one profile vs suspend whole account", async () => {
  const u = await newUser();
  const pat = await submitProfile(u, "patient", {});
  const s = await call("POST", `/admin/users/${u.id}/suspend`, { token: admin, body: { reason: "Fraud investigation" } });
  assert.equal(s.json.account_status, "SUSPENDED");
  assert.equal((await call("GET", "/users/me", { token: u.token })).status, 401);                              // existing session killed
  assert.equal((await call("POST", `/profiles/${pat.id}/actions/patient.records.own`, { token: u.token })).status, 401);
  const login = await call("POST", "/auth/login", { body: { identifier: u.email, password: PW } });
  assert.equal(login.status, 403); assert.equal(login.json.error.code, "ACCOUNT_RESTRICTED");
  assert.equal((await call("POST", "/auth/appeal", { body: { identifier: u.email, password: PW, message: "I did nothing wrong, please review." } })).status, 201);
  assert.equal((await call("POST", `/admin/users/${u.id}/restore`, { token: admin, body: { reason: "Appeal accepted" } })).json.account_status, "ACTIVE");
  assert.equal((await call("POST", "/auth/login", { body: { identifier: u.email, password: PW } })).status, 200);
});

test("16,17 users cannot reach admin; public signup cannot make admins", async () => {
  const u = await newUser();
  for (const [m, url] of [["GET", "/admin/dashboard"], ["GET", "/admin/users"], ["GET", "/admin/audit-logs"], ["POST", "/admin/users/x/suspend"]])
    assert.equal((await call(m, url, { token: u.token, body: m === "POST" ? { reason: "nope nope" } : undefined })).status, 401, url);
  assert.equal((await call("GET", "/admin/dashboard")).status, 401);
  assert.equal((await call("GET", "/users/me", { token: admin })).status, 401);    // admin token is not a user token
  const reg = await call("POST", "/auth/register", { body: { full_name: "Evil Admin", email: "evil@example.test", password: PW, confirm_password: PW, consent_privacy: true, is_admin: true, role: "admin", is_super: 1 } });
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM admin_accounts WHERE email='evil@example.test'").get().n, 0);
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM admin_accounts WHERE is_super=1").get().n, 1);
  assert.equal((await call("POST", "/users/me/roles", { token: reg.json.access_token, body: { role_ids: ["admin", role("patient")] } })).status, 400);
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM roles WHERE slug LIKE '%admin%' AND slug NOT LIKE '%administrator%'").get().n, 0);
  // a role cannot be given admin permissions
  const bad = await call("POST", "/admin/roles", { token: admin, body: { name: "Sneaky", category_id: "general", permissions: ["users.manage"] } });
  assert.equal(bad.status, 403);
  // admin wrong password / MFA
  assert.equal((await call("POST", "/admin/auth/login", { body: { identifier: ADMIN.email, password: "wrong-password" } })).status, 401);
  assert.equal((await call("POST", "/admin/auth/login", { body: { identifier: ADMIN.email, password: ADMIN.password, mfa_code: "000000" } })).status, 401);
  assert.equal((await call("POST", "/admin/auth/login", { body: { identifier: ADMIN.email, password: ADMIN.password } })).json.mfa_required, true);
});

test("18,19 password recovery is generic, single-use, revokes sessions", async () => {
  const u = await newUser();
  const o = (await call("POST", "/verification/mobile/send-otp", { token: u.token, body: { mobile: u.mobile } })).json.dev_only.otp;
  await call("POST", "/verification/mobile/verify-otp", { token: u.token, body: { mobile: u.mobile, otp: o } });
  const e = (await call("POST", "/verification/email/send", { token: u.token, body: { email: u.email } })).json.dev_only.token;
  await call("POST", "/verification/email/verify", { body: { token: e } });
  const known = await call("POST", "/auth/forgot-password", { body: { identifier: u.email } });
  const unknown = await call("POST", "/auth/forgot-password", { body: { identifier: "nobody@example.test" } });
  assert.equal(known.status, 200); assert.equal(unknown.status, 200); assert.equal(known.json.message, unknown.json.message);
  assert.equal(unknown.json.dev_only, undefined);
  const tok = known.json.dev_only.code_or_token;
  const NEW = "N3w!Secret#Value9";
  assert.equal((await call("POST", "/auth/reset-password", { body: { token: tok, new_password: NEW, confirm_password: "mismatch" } })).status, 400);
  assert.equal((await call("POST", "/auth/reset-password", { body: { token: tok, new_password: NEW, confirm_password: NEW } })).status, 200);
  assert.equal((await call("GET", "/users/me", { token: u.token })).status, 401);                                // old session revoked
  assert.equal((await call("POST", "/auth/refresh", { cookie: u.cookie })).status, 401);                          // refresh token revoked
  assert.equal((await call("POST", "/auth/reset-password", { body: { token: tok, new_password: "An0ther!Pass#77", confirm_password: "An0ther!Pass#77" } })).status, 400); // single use
  assert.equal((await call("POST", "/auth/login", { body: { identifier: u.email, password: PW } })).status, 401);
  assert.equal((await call("POST", "/auth/login", { body: { identifier: u.email, password: NEW } })).status, 200);
  // mobile OTP path + unverified contacts get nothing
  const u2 = await newUser();
  assert.equal((await call("POST", "/auth/forgot-password", { body: { identifier: u2.email } })).json.dev_only, undefined);
  // history: cannot reuse old password
  const f2 = await call("POST", "/auth/forgot-password", { body: { identifier: u.mobile } });
  const rr = await call("POST", "/auth/reset-password", { body: { identifier: u.mobile, token: f2.json.dev_only.code_or_token, new_password: PW, confirm_password: PW } });
  assert.equal(rr.json.error.code, "PASSWORD_REUSED");
  // no plaintext passwords anywhere
  assert.equal(app.db.prepare("SELECT COUNT(*) n FROM user_credentials WHERE password_hash NOT LIKE 'scrypt$%'").get().n, 0);
});

test("lockout after repeated failures; refresh rotation and reuse detection", async () => {
  const u = await newUser();
  for (let i = 0; i < 5; i++) await call("POST", "/auth/login", { body: { identifier: u.email, password: "Wrong!Pass#1234" } });
  assert.equal((await call("POST", "/auth/login", { body: { identifier: u.email, password: PW } })).json.error.code, "ACCOUNT_LOCKED");
  const v = await newUser();
  const r1 = await call("POST", "/auth/refresh", { cookie: v.cookie }); assert.equal(r1.status, 200);
  assert.equal((await call("POST", "/auth/refresh", { cookie: v.cookie })).status, 401);   // old token reused -> session killed
  assert.equal((await call("POST", "/auth/refresh", { cookie: r1.cookie })).status, 401);
});

test("20 audit trail: complete, immutable, hash-chained", async () => {
  const u = await newUser(); const p = await submitProfile(u, "yoga-instructor", { certifications: "RYT", experience_years: 3, services: "Yoga", location: "Nagpur" }, ["Certification document"]);
  await call("POST", `/admin/profiles/${p.id}/approve`, { token: admin, body: { reason: "Certificate verified" } });
  const logs = (await call("GET", `/admin/audit-logs?target_id=${p.id}`, { token: admin })).json.logs;
  assert.equal(logs.length, 1);
  assert.equal(logs[0].previous_status, "PENDING_VERIFICATION"); assert.equal(logs[0].new_status, "APPROVED");
  assert.equal(logs[0].reason, "Certificate verified"); assert.ok(logs[0].actor_id && logs[0].created_at);
  assert.throws(() => app.db.prepare("UPDATE admin_audit_logs SET reason='tampered'").run(), /immutable/);
  assert.throws(() => app.db.prepare("DELETE FROM admin_audit_logs").run(), /immutable/);
  assert.equal(verifyAuditChain(app).ok, true);
  assert.equal((await call("GET", "/admin/audit-logs/verify", { token: admin })).json.ok, true);
});

test("21,22 IDOR: nobody can touch another person's profile, document or data", async () => {
  const a = await newUser(), b = await newUser();
  const pa = await submitProfile(a, "patient", {});
  const d = await call("POST", "/users/me/documents", { token: a.token, body: { label: "ID", filename: "id.pdf", data_base64: tiny } });
  for (const [m, url] of [["PATCH", `/users/me/profiles/${pa.id}`], ["POST", `/users/me/profiles/${pa.id}/submit`], ["POST", `/users/me/profiles/${pa.id}/switch`], ["DELETE", `/users/me/roles/${pa.id}`], ["POST", `/profiles/${pa.id}/actions/patient.records.own`], ["GET", `/users/me/documents/${d.json.id}/download`]])
    assert.equal((await call(m, url, { token: b.token, body: { data: {} } })).status, 404, url);
  assert.equal((await call("GET", `/users/me/profiles`, { token: b.token })).json.profiles.length, 0);
  assert.equal((await call("GET", `/users/${a.id}`, { token: b.token })).status, 404);
  const own = await call("GET", `/users/me/documents/${d.json.id}/download`, { token: a.token });
  assert.equal(Buffer.from(own.json.data_base64, "base64").subarray(0, 4).toString(), "%PDF");
  const stored = fs.readdirSync(app.config.storageDir).map((f) => fs.readFileSync(path.join(app.config.storageDir, f)));
  assert.ok(stored.every((buf) => !buf.includes("%PDF")));     // encrypted on disk
  assert.equal((await call("POST", "/users/me/documents", { token: a.token, body: { label: "bad", data_base64: Buffer.from("MZ not a pdf").toString("base64") } })).status, 400);
});

test("admin: search, masking of contact data, role config, invitations", async () => {
  const u = await newUser({ full_name: "Searchable Sally" });
  const list = await call("GET", "/admin/users?q=searchable", { token: admin });
  assert.equal(list.json.total, 1);
  const det = await call("GET", `/admin/users/${u.id}`, { token: admin });
  assert.equal(det.json.account.account_no, u.user.account_no); assert.ok(det.json.identity);
  // restricted admin: invite with users.read only -> cannot suspend, sees masked contacts
  const inv = await call("POST", "/admin/admins/invite", { token: admin, body: { email: "viewer@example.test", permissions: ["users.read"] } });
  const acc = await call("POST", "/admin/auth/accept-invite", { body: { token: inv.json.dev_only.token, name: "Viewer", password: PW, confirm_password: PW } });
  assert.equal(acc.status, 201);
  let r = await call("POST", "/admin/auth/login", { body: { identifier: "viewer@example.test", password: PW } });
  const s = await call("POST", "/admin/auth/mfa/setup", { body: { enrollment_token: r.json.enrollment_token } });
  r = await call("POST", "/admin/auth/mfa/enable", { body: { enrollment_token: r.json.enrollment_token, code: totp(s.json.secret) } });
  const v = r.json.access_token;
  assert.equal((await call("POST", `/admin/users/${u.id}/suspend`, { token: v, body: { reason: "not allowed here" } })).json.error.code, "ADMIN_PERMISSION");
  assert.equal((await call("GET", "/admin/audit-logs", { token: v })).status, 403);
  const masked = (await call("GET", `/admin/users/${u.id}`, { token: v })).json;
  assert.ok(masked.mobile.value.includes("XXXXXX") && !masked.mobile.value.includes(u.mobile.slice(-8, -4) + u.mobile.slice(-4)));
  // role management: edit the catalogue
  const roles = (await call("GET", "/admin/roles", { token: admin })).json;
  const pid = roles.roles.find((x) => x.slug === "patient").id;
  assert.equal((await call("PATCH", `/admin/roles/${pid}`, { token: admin, body: { description: "Updated by admin" } })).status, 200);
  assert.equal((await call("GET", `/roles/${pid}`)).json.description, "Updated by admin");
  const nr = await call("POST", "/admin/roles", { token: admin, body: { name: "Telehealth Assistant", category_id: "healthcare", onboarding_schema: [{ key: "languages", label: "Languages", type: "text", required: true }], required_documents: [] } });
  assert.equal(nr.status, 201);
  assert.ok((await call("GET", "/roles?q=telehealth")).json.categories.length === 1);
  await call("PATCH", `/admin/roles/${nr.json.id}`, { token: admin, body: { is_active: false } });
  assert.equal((await call("POST", "/users/me/roles", { token: u.token, body: { role_ids: [nr.json.id] } })).status, 400);
  // admin recovery needs the emailed token AND a current MFA code
  const fp = await call("POST", "/admin/auth/forgot-password", { body: { email: ADMIN.email } });
  const NEWA = "Adm1n!NewSecret#42";
  assert.equal((await call("POST", "/admin/auth/reset-password", { body: { token: fp.json.dev_only.token, new_password: NEWA, confirm_password: NEWA, mfa_code: "000000" } })).status, 400);
  assert.equal((await call("POST", "/admin/auth/reset-password", { body: { token: fp.json.dev_only.token, new_password: NEWA, confirm_password: NEWA, mfa_code: totp(adminLogin.secret) } })).status, 200);
  assert.equal((await call("GET", "/admin/dashboard", { token: admin })).status, 401);   // sessions revoked
  ADMIN.password = NEWA; admin = await adminLogin();
  assert.equal((await call("GET", "/admin/dashboard", { token: admin })).status, 200);
});

test("24 header/CSRF protections and generic errors", async () => {
  const r = await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json" }, body: "{}" });
  assert.equal(r.status, 403);
  const r2 = await fetch(base + "/auth/login", { method: "POST", headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect", Origin: "https://evil.example" }, body: "{}" });
  assert.equal(r2.status, 403);
  assert.equal(r.headers.get("x-content-type-options"), "nosniff");
  void sha256;
});
