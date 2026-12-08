import http from "node:http";

export class HttpError extends Error {
  constructor(status, code, message, extra) { super(message); this.status = status; this.code = code; this.extra = extra; }
}
export const bad = (m, code = "BAD_REQUEST", extra) => new HttpError(400, code, m, extra);
export const unauthorized = (m = "Authentication required") => new HttpError(401, "UNAUTHENTICATED", m);
export const forbidden = (m = "You do not have permission to do this", code = "FORBIDDEN") => new HttpError(403, code, m);
export const notFound = (m = "Not found") => new HttpError(404, "NOT_FOUND", m);

export function parseCookies(h = "") {
  const out = {};
  for (const part of h.split(";")) { const i = part.indexOf("="); if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim()); }
  return out;
}
export function cookie(name, value, { path = "/", maxAgeMs, secure } = {}) {
  return `${name}=${encodeURIComponent(value)}; Path=${path}; HttpOnly; SameSite=Strict${secure ? "; Secure" : ""}` +
    (maxAgeMs !== undefined ? `; Max-Age=${Math.floor(maxAgeMs / 1000)}` : "");
}

// In-memory sliding-window rate limiter (per process). Use a shared store (Redis) when running several instances.
export function makeLimiter(enabled = true) {
  const hits = new Map();
  return function limit(name, key, max, windowMs) {
    if (!enabled) return;
    const k = name + "|" + key, t = Date.now();
    const arr = (hits.get(k) || []).filter((x) => t - x < windowMs);
    if (arr.length >= max) {
      hits.set(k, arr);
      throw new HttpError(429, "RATE_LIMITED", "Too many requests. Please wait and try again.");
    }
    arr.push(t); hits.set(k, arr);
  };
}

export function createRouter() {
  const routes = [];
  const add = (method, pattern, ...handlers) => {
    const keys = [];
    const re = new RegExp("^" + pattern.replace(/\{(\w+)\}/g, (_, k) => { keys.push(k); return "([^/]+)"; }) + "/?$");
    routes.push({ method, re, keys, handlers });
  };
  const match = (method, path) => {
    for (const r of routes) {
      if (r.method !== method) continue;
      const m = r.re.exec(path);
      if (m) return { r, params: Object.fromEntries(r.keys.map((k, i) => [k, decodeURIComponent(m[i + 1])])) };
    }
    return null;
  };
  const pathExists = (path) => routes.some((r) => r.re.test(path));
  return { add, match, pathExists };
}

async function readBody(req, max) {
  const chunks = []; let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > max) throw new HttpError(413, "TOO_LARGE", "Request body too large");
    chunks.push(c);
  }
  if (!size) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString("utf8")); }
  catch { throw bad("Request body must be valid JSON", "INVALID_JSON"); }
}

export function createServer({ router, config, limiter, onRequest }) {
  return http.createServer(async (req, res) => {
    const send = (status, body, headers = {}) => {
      res.writeHead(status, {
        "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff", "X-Frame-Options": "DENY", "Referrer-Policy": "no-referrer",
        "Content-Security-Policy": "default-src 'none'; frame-ancestors 'none'",
        ...(config.isProd ? { "Strict-Transport-Security": "max-age=31536000; includeSubDomains" } : {}), ...headers,
      });
      res.end(JSON.stringify(body));
    };
    try {
      const url = new URL(req.url, "http://x");
      const ip = req.socket.remoteAddress || "";
      limiter("global", ip, 600, 60e3);
      const hit = router.match(req.method, url.pathname);
      if (!hit) throw (router.pathExists(url.pathname) ? new HttpError(405, "METHOD_NOT_ALLOWED", "Method not allowed") : notFound("Unknown endpoint"));
      // Cross-site request protection for state-changing calls: custom header + same-origin Origin check.
      if (req.method !== "GET") {
        if (req.headers["x-requested-with"] !== "healthcare-connect") throw forbidden("Missing request header", "CSRF");
        const origin = req.headers.origin;
        if (origin && !config.allowedOrigins.includes(origin)) throw forbidden("Origin not allowed", "CSRF");
      }
      const body = req.method === "GET" ? {} : await readBody(req, config.maxUploadBytes * 1.5);
      const ctx = { req, res, ip, params: hit.params, query: Object.fromEntries(url.searchParams), body, setCookies: [],
        ua: String(req.headers["user-agent"] || "").slice(0, 200), cookies: parseCookies(req.headers.cookie), limiter };
      let result;
      for (const h of hit.r.handlers) { const r = await h(ctx); if (r !== undefined) result = r; }
      const headers = ctx.setCookies.length ? { "Set-Cookie": ctx.setCookies } : {};
      send(result?.__status || 200, result?.__status ? result.body : (result ?? { ok: true }), headers);
    } catch (e) {
      if (e instanceof HttpError) send(e.status, { error: { code: e.code, message: e.message, ...(e.extra || {}) } });
      else { console.error("Unhandled error:", e); send(500, { error: { code: "SERVER_ERROR", message: "Something went wrong" } }); }
    }
  });
}
export const created = (body) => ({ __status: 201, body });
