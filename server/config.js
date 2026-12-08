// Central configuration. Secrets come from the environment; nothing secret is hard-coded.
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const env = process.env;
const isProd = env.APP_ENV === "production";

// In development only, secrets are generated once and kept in server/data (git-ignored).
function devSecret(name, bytes) {
  const file = path.join(here, "data", ".dev-secrets.json");
  let all = {};
  try { all = JSON.parse(fs.readFileSync(file, "utf8")); } catch { /* first run */ }
  if (!all[name]) {
    all[name] = crypto.randomBytes(bytes).toString("hex");
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(all), { mode: 0o600 });
  }
  return all[name];
}
function secret(name, bytes) {
  if (env[name]) return env[name];
  if (isProd) throw new Error(`${name} must be set in production`);
  return devSecret(name, bytes);
}

export function loadConfig(overrides = {}) {
  const cfg = {
    isProd,
    port: Number(env.PORT || 4000),
    dbPath: env.DB_PATH || path.join(here, "data", "healthcare.db"),
    storageDir: env.STORAGE_DIR || path.join(here, "data", "documents"),
    jwtSecret: secret("JWT_SECRET", 32),
    // 32-byte key (64 hex chars) for AES-256-GCM encryption of identity data and documents.
    dataKey: Buffer.from(secret("DATA_ENCRYPTION_KEY", 32).slice(0, 64), "hex"),
    otpPepper: secret("OTP_PEPPER", 16),
    // Development-only OTP/email delivery: writes to dev_outbox and (optionally) echoes the code in the API response.
    devDelivery: env.DEV_DELIVERY ? env.DEV_DELIVERY === "1" : !isProd,
    smsProvider: env.SMS_PROVIDER || "",     // e.g. "msg91" - adapter must be added, see server/services/delivery.js
    emailProvider: env.EMAIL_PROVIDER || "", // e.g. "smtp"
    appUrl: env.APP_URL || "http://localhost:5173",
    allowedOrigins: (env.ALLOWED_ORIGINS || "http://localhost:5173,http://localhost:4000").split(","),
    superAdminEmail: env.SUPER_ADMIN_EMAIL || "",
    
        // One-time key needed on the /admin/setup page. If unset in development, a random one is printed in the server console at start-up.
    adminSetupKey: env.ADMIN_SETUP_KEY || "",

    superAdminPassword: env.SUPER_ADMIN_PASSWORD || "",
    otp: { ttlMs: 10 * 60e3, maxAttempts: 5, resendCooldownMs: 30e3, maxPerHour: 5 },
    emailToken: { ttlMs: 10 * 60e3, maxPerHour: 5 },
    resetToken: { ttlMs: 10 * 60e3, maxPerHour: 5, maxAttempts: 5 },
    lockout: { maxFailures: 5, windowMs: 15 * 60e3 },
    accessTtlMs: 15 * 60e3,
    refreshTtlMs: 7 * 24 * 3600e3,
    adminAccessTtlMs: 10 * 60e3,
    adminSessionMaxMs: 8 * 3600e3,
    maxUploadBytes: 5 * 1024 * 1024,
    // Authenticator (TOTP) is mandatory in production; in the simulation admins sign in with email + password only.
    mfaRequired: env.ADMIN_MFA_REQUIRED ? env.ADMIN_MFA_REQUIRED === "1" : isProd,
    rateLimit: true,
  };
  return Object.assign(cfg, overrides);
}
