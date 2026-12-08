import { loadConfig } from "./config.js";
import { openDb } from "./db.js";
import { createRouter, createServer, makeLimiter } from "./lib/http.js";
import { seedRoles, bootstrapSuperAdmin } from "./services/seed.js";
import { authRoutes } from "./routes/auth.js";
import { verifyRoutes } from "./routes/verify.js";
import { profileRoutes } from "./routes/profiles.js";
import { adminRoutes } from "./routes/admin.js";

const startedAt = Date.now();

// Friendly status page shown at http://localhost:4000/ (the API itself lives under /api/v1/...).
function statusPage(config) {
  const env = config.isProd ? "Production" : "Development";
  const mins = Math.floor((Date.now() - startedAt) / 60000);
  const up = mins < 1 ? "just started" : mins < 60 ? `${mins} min` : `${Math.floor(mins / 60)} h ${mins % 60} min`;
  return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Healthcare Connect · Backend</title>
<style>
  *{box-sizing:border-box}
  body{margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;color:#e8ebf4;
    background:radial-gradient(900px 500px at 15% 10%,#1d2a52 0,transparent 60%),radial-gradient(800px 500px at 90% 90%,#2a1b4d 0,transparent 55%),#0e0f13}
  .card{width:min(520px,92vw);padding:32px;border-radius:22px;background:rgba(255,255,255,.05);border:1px solid rgba(255,255,255,.12);box-shadow:0 20px 60px rgba(0,0,0,.45)}
  .logo{display:flex;align-items:center;gap:10px;font-weight:700;font-size:18px}
  .logo i{display:grid;place-items:center;width:34px;height:34px;border-radius:10px;background:linear-gradient(135deg,#6d8bff,#b06dff);font-style:normal}
  h1{margin:22px 0 6px;font-size:28px;display:flex;align-items:center;gap:12px}
  .dot{width:14px;height:14px;border-radius:50%;background:#22c55e;box-shadow:0 0 0 0 rgba(34,197,94,.7);animation:p 1.8s infinite}
  @keyframes p{70%{box-shadow:0 0 0 12px rgba(34,197,94,0)}100%{box-shadow:0 0 0 0 rgba(34,197,94,0)}}
  p.sub{margin:0 0 22px;color:#9aa3bd}
  dl{display:grid;grid-template-columns:auto 1fr;gap:10px 18px;margin:0 0 24px;font-size:14px}
  dt{color:#8b94b0}dd{margin:0;font-weight:600;text-align:right}
  .ok{color:#4ade80}
  .row{display:flex;gap:10px;flex-wrap:wrap}
  a.btn{flex:1;min-width:150px;text-align:center;padding:12px 16px;border-radius:12px;text-decoration:none;font-weight:600;font-size:14px;color:#fff;background:#14224f;border:1px solid rgba(255,255,255,.14)}
  a.btn:hover{background:#1c2f6e}a.ghost{background:transparent}
  small{display:block;margin-top:18px;color:#6f7893;font-size:12px;text-align:center}
</style></head><body>
<main class="card">
  <div class="logo"><i>+</i> Healthcare Connect</div>
  <h1><span class="dot"></span> Backend server is running</h1>
  <p class="sub">The identity &amp; admin API is online and ready to receive requests.</p>
  <dl>
    <dt>Status</dt><dd class="ok">Online ✓</dd>
    <dt>Environment</dt><dd>${env}</dd>
    <dt>Port</dt><dd>${config.port}</dd>
    <dt>Uptime</dt><dd>${up}</dd>
  </dl>
  <div class="row">
    <a class="btn" href="http://localhost:5173" target="_blank" rel="noreferrer">Open user website</a>
    <a class="btn ghost" href="http://localhost:5173/admin/login" target="_blank" rel="noreferrer">Open admin website</a>
    <a class="btn ghost" href="/api/v1/health">API health check</a>
  </div>
  <small>This page is only a status screen. The website itself runs on port 5173 (npm run dev).</small>
</main></body></html>`;
}

export function createApp(overrides = {}) {
  const config = loadConfig(overrides);
  const db = openDb(config.dbPath);
  const app = { config, db };
  seedRoles(app);
  const bootstrap = bootstrapSuperAdmin(app);
  const router = createRouter();
  for (const r of [authRoutes, verifyRoutes, profileRoutes, adminRoutes]) r(app, router);
  router.add("GET", "/api/v1/health", () => ({ ok: true }));
  const server = createServer({ router, config, limiter: makeLimiter(config.rateLimit) });

  // Serve the status page for GET "/" and hand every other request to the normal API handler.
  const apiHandler = server.listeners("request")[0];
  server.removeAllListeners("request");
  server.on("request", (req, res) => {
    const path = (req.url || "").split("?")[0];
    if (req.method === "GET" && (path === "/" || path === "/index.html")) {
      res.writeHead(200, {
        "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; frame-ancestors 'none'",
      });
      return res.end(statusPage(config));
    }
    return apiHandler(req, res);
  });
  return { app, server, bootstrap };
}