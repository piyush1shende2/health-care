import { createApp } from "./app.js";

const { app, server, bootstrap, setupKey, setupKeyGenerated } = createApp();
server.listen(app.config.port, () => {
  console.log(`Healthcare Connect API on http://localhost:${app.config.port}  (${app.config.isProd ? "production" : "development"})`);
  if (app.config.devDelivery) console.log("DEV DELIVERY ON: OTPs/links are written to the dev_outbox table and echoed in API responses. Never use in production.");
  if (bootstrap === "created") console.log("Super Admin created from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD. Remove the password from the environment now.");
  if (bootstrap === "not-configured") {
    console.log("No administrator yet. Create it on the website at /admin/setup (the only administrator account), or set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD once and restart.");
    if (setupKey) console.log(`ADMIN SETUP KEY: ${setupKey}   ${setupKeyGenerated ? "(random, valid until this server stops; or set ADMIN_SETUP_KEY)" : "(from ADMIN_SETUP_KEY)"}`);
    else console.log("Admin setup page is disabled (production needs ADMIN_SETUP_KEY).");
  }
});