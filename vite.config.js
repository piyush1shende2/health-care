import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api is forwarded to the identity server (npm run server) so cookies stay same-origin in development.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, open: true, proxy: { "/api": "http://localhost:4000" } },
});
