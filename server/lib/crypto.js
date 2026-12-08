import crypto from "node:crypto";

const b64u = (b) => Buffer.from(b).toString("base64url");
export const uuid = () => crypto.randomUUID();
export const randomToken = (n = 32) => crypto.randomBytes(n).toString("base64url");
export const sha256 = (s) => crypto.createHash("sha256").update(s).digest("hex");
export const hmac = (key, s) => crypto.createHmac("sha256", key).update(s).digest("hex");
export const safeEqual = (a, b) => {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
};
export const randomDigits = (n = 6) => {
  let s = "";
  while (s.length < n) s += crypto.randomInt(0, 10);
  return s;
};

// ---- Password hashing. Format: scrypt$N$r$p$salt$hash (algorithm-tagged so a stronger one can replace it).
// Argon2id is only built into Node >= 24.7; this build targets Node 22, so scrypt (memory-hard) is used.
const SCRYPT = { N: 1 << 15, r: 8, p: 1 };
export function hashPassword(password) {
  const salt = crypto.randomBytes(16);
  const h = crypto.scryptSync(password, salt, 32, { ...SCRYPT, maxmem: 128 * 1024 * 1024 });
  return `scrypt$${SCRYPT.N}$${SCRYPT.r}$${SCRYPT.p}$${salt.toString("base64")}$${h.toString("base64")}`;
}
export function verifyPassword(password, stored) {
  try {
    const [alg, N, r, p, salt, hash] = stored.split("$");
    if (alg !== "scrypt") return false;
    const h = crypto.scryptSync(password, Buffer.from(salt, "base64"), 32,
      { N: +N, r: +r, p: +p, maxmem: 128 * 1024 * 1024 });
    return crypto.timingSafeEqual(h, Buffer.from(hash, "base64"));
  } catch { return false; }
}
// Used to keep response time similar when the account does not exist.
export const DUMMY_HASH = hashPassword("dummy-password-for-timing");

// ---- Signed access tokens (HS256). Revocation is enforced by also checking the session row.
export function signToken(payload, secret) {
  const body = b64u(JSON.stringify(payload));
  return body + "." + crypto.createHmac("sha256", secret).update(body).digest("base64url");
}
export function verifyToken(token, secret) {
  if (typeof token !== "string") return null;
  const [body, sig] = token.split(".");
  if (!body || !sig) return null;
  const good = crypto.createHmac("sha256", secret).update(body).digest("base64url");
  if (!safeEqual(sig, good)) return null;
  try {
    const p = JSON.parse(Buffer.from(body, "base64url").toString());
    return p.exp > Date.now() ? p : null;
  } catch { return null; }
}

// ---- AES-256-GCM for identity data and stored documents.
export function encrypt(key, buf) {
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv("aes-256-gcm", key, iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
}
export function decrypt(key, blob) {
  const d = crypto.createDecipheriv("aes-256-gcm", key, blob.subarray(0, 12));
  d.setAuthTag(blob.subarray(12, 28));
  return Buffer.concat([d.update(blob.subarray(28)), d.final()]);
}

// ---- TOTP (RFC 6238) for administrator MFA.
const B32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
export const newTotpSecret = () => {
  const bytes = crypto.randomBytes(20); let bits = "", out = "";
  for (const b of bytes) bits += b.toString(2).padStart(8, "0");
  for (let i = 0; i < bits.length; i += 5) out += B32[parseInt(bits.slice(i, i + 5).padEnd(5, "0"), 2)];
  return out;
};
const b32decode = (s) => {
  let bits = ""; for (const ch of s) bits += B32.indexOf(ch).toString(2).padStart(5, "0");
  const out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2));
  return Buffer.from(out);
};
export function totp(secret, t = Date.now()) {
  const counter = Buffer.alloc(8); counter.writeBigUInt64BE(BigInt(Math.floor(t / 30000)));
  const h = crypto.createHmac("sha1", b32decode(secret)).update(counter).digest();
  const o = h[h.length - 1] & 15;
  const n = ((h[o] & 0x7f) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return String(n % 1e6).padStart(6, "0");
}
export const verifyTotp = (secret, code, t = Date.now()) =>
  [-1, 0, 1].some((w) => safeEqual(totp(secret, t + w * 30000), String(code)));
