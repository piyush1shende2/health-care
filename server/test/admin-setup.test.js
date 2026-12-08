import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createApp } from "../app.js";

const KEY = "setup-key-for-tests";
const PW = "Adm1n!Setup#2026";
function start(over = {}) {
  const { app, server } = createApp({ dbPath: ":memory:", rateLimit: false, devDelivery: true, storageDir: fs.mkdtempSync(path.join(os.tmpdir(), "hc-")), mfaRequired: false,
    superAdminEmail: "", superAdminPassword: "", adminSetupKey: KEY, otp: { ttlMs: 300000, maxAttempts: 3, resendCooldownMs: 0, maxPerHour: 50 }, ...over });
  return new Promise((r) => server.listen(0, () => r({ app, server, base: `http://127.0.0.1:${server.address().port}/api/v1` })));
}
const mk = (base) => async (method, url, body) => {
  const res = await fetch(base + url, { method, headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect" }, body: body && method !== "GET" ? JSON.stringify(body) : undefined });
  return { status: res.status, json: await res.json().catch(() => ({})) };
};
const form = (over = {}) => ({ full_name: "Chief Admin", email: "chief@example.test", mobile: "9876500001", password: PW, confirm_password: PW, dob: "1985-01-01",
  preferred_language: "English", country: "India", state: "Maharashtra", district: "Nagpur", city_village: "Nagpur", consent_privacy: true, setup_key: KEY, ...over });
async function proofFor(call, kind, value) {
  const s = await call("POST", "/auth/pre-verify/send", { kind, value });
  assert.equal(s.status, 200, JSON.stringify(s.json));
  const c = await call("POST", "/auth/pre-verify/confirm", { kind, value, otp: s.json.dev_only.otp });
  assert.equal(c.status, 200, JSON.stringify(c.json));
  return c.json.proof;
}

test("admin setup: key, verified email, then exactly one administrator", async () => {
  const { app, server, base } = await start(); const call = mk(base);
  try {
    assert.equal((await call("GET", "/admin/setup/status")).json.open, true);
    const emailProof = await proofFor(call, "EMAIL", "chief@example.test");
    // wrong key and missing email proof are refused
    assert.equal((await call("POST", "/admin/setup", form({ setup_key: "nope", email_proof: emailProof }))).json.error.code, "SETUP_KEY");
    assert.equal((await call("POST", "/admin/setup", form())).json.error.code, "EMAIL_NOT_VERIFIED");
    assert.equal((await call("POST", "/admin/setup", form({ password: "weak", confirm_password: "weak", email_proof: emailProof }))).status, 400);
    // success
    const mobileProof = await proofFor(call, "MOBILE", "+919876500001");
    const ok = await call("POST", "/admin/setup", form({ email_proof: emailProof, mobile_proof: mobileProof }));
    assert.equal(ok.status, 201, JSON.stringify(ok.json));
    assert.equal(ok.json.admin_code, "HC-ADMIN-0001");
    const row = app.db.prepare("SELECT * FROM admin_accounts").get();
    assert.equal(row.is_super, 1); assert.ok(row.mobile_verified_at && row.email_verified_at); assert.equal(row.city_village, "Nagpur");
    // it is the only one: setup is closed, a second attempt is refused, the database itself refuses too
    assert.equal((await call("GET", "/admin/setup/status")).json.open, false);
    const emailProof2 = await proofFor(call, "EMAIL", "second@example.test");
    const again = await call("POST", "/admin/setup", form({ email: "second@example.test", email_proof: emailProof2 }));
    assert.equal(again.status, 403); assert.equal(again.json.error.code, "SINGLE_ADMIN");
    assert.throws(() => app.db.prepare("INSERT INTO admin_accounts (id,admin_code,email,name,password_hash) VALUES ('x','HC-ADMIN-0002','z@example.test','Z','h')").run(), /Only one administrator/);
    // the new administrator can sign in
    const login = await call("POST", "/admin/auth/login", { identifier: "chief@example.test", password: PW });
    assert.equal(login.status, 200, JSON.stringify(login.json)); assert.ok(login.json.access_token);
  } finally { server.close(); }
});

test("admin setup is disabled in production without a setup key, and closed when an admin already exists", async () => {
  const a = await start({ adminSetupKey: "", isProd: true }); const callA = mk(a.base);
  try {
    assert.equal((await callA("GET", "/admin/setup/status")).json.open, false);
    assert.equal((await callA("POST", "/admin/setup", form())).json.error.code, "SETUP_DISABLED");
  } finally { a.server.close(); }
  const b = await start({ superAdminEmail: "root@example.test", superAdminPassword: "Str0ng!Passw0rd#x" }); const callB = mk(b.base);
  try {
    assert.equal((await callB("GET", "/admin/setup/status")).json.open, false);
    assert.equal((await callB("POST", "/admin/setup", form())).json.error.code, "SINGLE_ADMIN");
  } finally { b.server.close(); }
});