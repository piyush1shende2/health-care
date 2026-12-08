import { createApp } from "./app.js";

const { app, server, bootstrap } = createApp();
server.listen(app.config.port, () => {
  console.log(`Healthcare Connect API on http://localhost:${app.config.port}  (${app.config.isProd ? "production" : "development"})`);
  if (app.config.devDelivery) console.log("DEV DELIVERY ON: OTPs/links are written to the dev_outbox table and echoed in API responses. Never use in production.");
  if (bootstrap === "created") console.log("Super Admin created from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD. Remove the password from the environment now.");
  if (bootstrap === "not-configured") console.log("No Super Admin yet: set SUPER_ADMIN_EMAIL and SUPER_ADMIN_PASSWORD once, then restart.");
});
