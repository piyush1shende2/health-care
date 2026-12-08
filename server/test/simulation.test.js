import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.js";

// Simulation mode: email + password only, 10-minute codes, Verify-button flows.
const { app, server } = createApp({ dbPath: ":memory:", rateLimit: false, devDelivery: true, storageDir: fs.mkdtempSync(path.join(os.tmpdir(), "hc-")),
  superAdminEmail: "root@example.test", superAdminPassword: "Str0ng!Passw0rd#x" });
await new Promise((r) => server.listen(0, r));
const base = `http://127.0.0.1:${server.address().port}/api/v1`;
const call = async (method, url, { body, token } = {}) => {
  const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect", ...(token ? { Authorization: "Bearer " + token } : {}) }, body: body && method !== "GET" ? JSON.stringify(body) : undefined });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
test.after(() => server.close());

test("admin signs in with email and password only", async () => {
  const r = await call("POST", "/admin/auth/login", { body: { identifier: "root@example.test", password: "Str0ng!Passw0rd#x" } });
  assert.equal(r.status, 200); assert.ok(r.json.access_token);
  assert.equal((await call("GET", "/admin/dashboard", { token: r.json.access_token })).status, 200);
  assert.equal((await call("POST", "/admin/auth/login", { body: { identifier: "root@example.test", password: "wrong" } })).status, 401);
});

test("all codes last 10 minutes", () => {
  for (const ms of [app.config.otp.ttlMs, app.config.emailToken.ttlMs, app.config.resetToken.ttlMs]) assert.equal(ms, 600000);
});

test("verify buttons: mobile OTP, email OTP, Aadhaar simulated OTP", async () => {
  const PW = "Tr1cky!Pass#2026";
  const reg = await call("POST", "/auth/register", { body: { full_name: "Sim Person", mobile: "9876500001", email: "sim@example.test", password: PW, confirm_password: PW, consent_privacy: true } });
  const t = reg.json.access_token;
  const m = await call("POST", "/verification/mobile/send-otp", { token: t, body: { mobile: "9876500001" } });
  assert.equal((await call("POST", "/verification/mobile/verify-otp", { token: t, body: { mobile: "9876500001", otp: m.json.dev_only.otp } })).status, 200);
  const e = await call("POST", "/verification/email/send", { token: t, body: { email: "sim@example.test" } });
  assert.match(e.json.dev_only.otp, /^\d{6}$/);
  const wrong = e.json.dev_only.otp === "000000" ? "111111" : "000000";
  assert.equal((await call("POST", "/verification/email/verify-otp", { token: t, body: { otp: wrong } })).status, 400);
  assert.equal((await call("POST", "/verification/email/verify-otp", { token: t, body: { otp: e.json.dev_only.otp } })).status, 200);
  assert.equal((await call("POST", "/verification/identity/send-otp", { token: t })).status, 400);   // number must be entered first
  await call("POST", "/verification/identity/submit", { token: t, body: { aadhaar: "234567891234" } });
  const a = await call("POST", "/verification/identity/send-otp", { token: t });
  const ok = await call("POST", "/verification/identity/verify-otp", { token: t, body: { otp: a.json.dev_only.otp } });
  assert.equal(ok.status, 200);
  assert.equal(ok.json.status, "FORMAT_ACCEPTED");                       // still never "verified"
  assert.equal(ok.json.simulated_otp_confirmed, true);
  assert.match(ok.json.notice, /Official identity verification not performed/);
  const st = (await call("GET", "/verification/status", { token: t })).json;
  assert.equal(st.mobile.status, "VERIFIED"); assert.equal(st.email.status, "VERIFIED");
});

test("registration form: verify mobile (+44), email and Aadhaar before the account exists, with full address", async () => {
  const PW = "Tr1cky!Pass#2026";
  const proofOf = async (kind, value) => {
    const s = await call("POST", "/auth/pre-verify/send", { body: { kind, value } });
    assert.equal(s.status, 200, JSON.stringify(s.json));
    const wrong = s.json.dev_only.otp === "000000" ? "111111" : "000000";
    assert.equal((await call("POST", "/auth/pre-verify/confirm", { body: { kind, value, otp: wrong } })).status, 400);
    const c = await call("POST", "/auth/pre-verify/confirm", { body: { kind, value, otp: s.json.dev_only.otp } });
    assert.equal(c.status, 200); return c.json.proof;
  };
  const body = { full_name: "Intl Person", mobile: "+44 7700 900123", email: "intl@example.test", aadhaar: "2345 6789 1234", password: PW, confirm_password: PW, consent_privacy: true,
    country: "India", state: "Maharashtra", district: "Nagpur", city_village: "Kamptee", locality: "Civil Lines", pincode: "440001", address_line: "Flat 4, Green Park", latitude: 21.1458, longitude: 79.0882 };
  body.mobile_proof = await proofOf("MOBILE", body.mobile);
  body.email_proof = await proofOf("EMAIL", body.email);
  body.aadhaar_proof = await proofOf("AADHAAR", body.aadhaar);
  const r = await call("POST", "/auth/register", { body });
  assert.equal(r.status, 201, JSON.stringify(r.json));
  assert.equal(r.json.user.mobile.value, "+447700900123"); assert.equal(r.json.user.mobile.status, "VERIFIED");
  assert.equal(r.json.user.email.status, "VERIFIED");
  assert.equal(r.json.user.identity_status, "FORMAT_ACCEPTED");
  assert.equal(r.json.user.address.latitude, 21.1458); assert.equal(r.json.user.address.address_line, "Flat 4, Green Park");
  assert.equal((await call("GET", "/verification/status", { token: r.json.access_token })).json.identity.simulated_otp_confirmed, true);
  // already-registered contact is refused at the Verify step; proof for a different value is ignored
  assert.equal((await call("POST", "/auth/pre-verify/send", { body: { kind: "MOBILE", value: "+447700900123" } })).status, 409);
  const other = { ...body, full_name: "Other", mobile: "+447700900999", email: "other@example.test", aadhaar: undefined, aadhaar_proof: undefined };
  const r2 = await call("POST", "/auth/register", { body: other });    // mobile_proof belongs to a different number
  assert.equal(r2.json.user.mobile.status, "NOT_VERIFIED"); assert.equal(r2.json.user.email.status, "NOT_VERIFIED");
  // bad coordinates are rejected
  assert.equal((await call("POST", "/auth/register", { body: { ...other, mobile: "+447700900555", email: "c@example.test", latitude: 123, longitude: 5 } })).status, 400);
  assert.equal((await call("POST", "/auth/register", { body: { ...other, mobile: "+447700900556", email: "d@example.test", latitude: 12, longitude: undefined } })).status, 400);
  // sign in with the international number
  assert.equal((await call("POST", "/auth/login", { body: { identifier: "+44 7700 900123", password: PW } })).status, 200);
});
