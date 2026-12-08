import { PROVIDERS, PRODUCTS, JOBS, STARTUPS, CAMPS, SEED_DONORS, VEHICLES } from "./sample.js";

// One entry per module shown in the "stream" on the home screen.
export const MODULES = [
  { id: "emergency", path: "/emergency", title: "Emergency", tag: "Call 112 · no login", glyph: "112", c1: "#ffd2c4", c2: "#ff6a45", motif: "rings",
    lines: ["CALL_112_FIRST", "LOCATION_ONLY_WITH_PERMISSION", "NO_LOGIN_REQUIRED"] },
  { id: "find", path: "/find", title: "Find Healthcare", tag: "Doctors · hospitals · labs", glyph: "?", c1: "#d8e4ff", c2: "#8fa8ee", motif: "dots",
    lines: ["MATCHING_SAMPLE_PROVIDERS", "FILTER_DISTANCE_AND_VERIFIED", "SIMULATION_DATA"] },
  { id: "rural", path: "/rural", title: "Rural Access", tag: "Offline registration", glyph: "~", c1: "#e6e9c8", c2: "#9bb66a", motif: "waves",
    lines: ["LOCAL_QUEUE_READY", "SYNC_WHEN_ONLINE", "DUPLICATES_NEVER_OVERWRITTEN"] },
  { id: "documents", path: "/documents", title: "Documents", tag: "We assist · authorities issue", glyph: "ID", c1: "#efe3d3", c2: "#c9a77d", motif: "grid",
    lines: ["TRACKING_APPLICATIONS", "NO_FAKE_CERTIFICATES", "AUTHORITY_ISSUES_FINAL_DOCUMENT"] },
  { id: "marketplace", path: "/marketplace", title: "Marketplace", tag: "Medicine · equipment", glyph: "Rx", c1: "#d9f0e6", c2: "#6fc2a0", motif: "stripes",
    lines: ["PRESCRIPTION_CHECK_REQUIRED", "NO_PAYMENT_CONNECTED", "SAMPLE_CATALOGUE"] },
  { id: "blood", path: "/blood", title: "Blood Donors", tag: "Donate · request", glyph: "O-", c1: "#ffd6dc", c2: "#f0707a", motif: "rings",
    lines: ["COMPATIBILITY_MATCHING", "CONTACT_DETAILS_PRIVATE", "ALERTS_SIMULATED"] },
  { id: "community", path: "/community", title: "Community", tag: "Camps · NGOs · volunteers", glyph: "+", c1: "#f6e4c8", c2: "#f0b36a", motif: "dots",
    lines: ["UPCOMING_CAMPS", "VOLUNTEER_SIGNUP", "SAMPLE_ORGANISATIONS"] },
  { id: "careers", path: "/careers", title: "Education & Careers", tag: "Jobs · training", glyph: "CV", c1: "#e0dcff", c2: "#9a8cf0", motif: "waves",
    lines: ["OPEN_ROLES", "COURSES_AND_CERTIFICATES", "APPLICATIONS_STAY_LOCAL"] },
  { id: "business", path: "/business", title: "Business Network", tag: "Startups · investors", glyph: "$", c1: "#d6eef5", c2: "#66b7d4", motif: "grid",
    lines: ["STARTUP_PROFILES", "SECURE_ENQUIRIES", "NOT_INVESTMENT_ADVICE"] },
  { id: "network", path: "/network", title: "Healthcare Network", tag: "Connect · message", glyph: "<>", c1: "#e9e9ee", c2: "#a5a8c0", motif: "stripes",
    lines: ["CONNECTIONS_ARE_OPT_IN", "NO_RECORD_ACCESS_BY_DEFAULT", "MESSAGES_LOCAL_ONLY"] },
  { id: "records", path: "/records", title: "Medical Records", tag: "Consent vault", glyph: "[ ]", c1: "#dfe8e0", c2: "#86a38f", motif: "rings",
    lines: ["YOU_CONTROL_ACCESS", "GRANT_AND_REVOKE", "ACCESS_LOG_KEPT"] },
  { id: "ambulance", path: "/ambulance", title: "Ambulance Desk", tag: "Provider view", glyph: "AM", c1: "#ffe0b8", c2: "#f59a3d", motif: "dots",
    lines: ["INCIDENTS_FROM_EMERGENCY_PAGE", "ACCEPT_WITH_VEHICLE", "DISPATCH_ONLY_AFTER_ACCEPT"] },
];

const read = (k, f) => {
  try { const s = localStorage.getItem("hc:" + k); return s ? JSON.parse(s) : f; } catch { return f; }
};

// Real numbers computed from sample data and what you created in the simulation.
export function getMetrics() {
  const donors = read("donors", SEED_DONORS);
  const vehicles = read("vehicles", VEHICLES);
  const conns = read("conns", {});
  return {
    emergency: { v: "112", l: "OFFICIAL_NUMBER" },
    find: { v: PROVIDERS.length, l: "SAMPLE_PROVIDERS" },
    rural: { v: read("rural", []).filter((r) => r.status === "Pending sync").length, l: "PENDING_SYNC" },
    documents: { v: read("docapps", []).length, l: "APPLICATIONS" },
    marketplace: { v: PRODUCTS.length, l: "CATALOGUE_ITEMS" },
    blood: { v: donors.filter((d) => d.available).length, l: "DONORS_AVAILABLE" },
    community: { v: CAMPS.length, l: "CAMPS_LISTED" },
    careers: { v: JOBS.length, l: "OPEN_ROLES" },
    business: { v: STARTUPS.length, l: "STARTUPS" },
    network: { v: Object.values(conns).filter((s) => s === "connected").length, l: "CONNECTIONS" },
    records: { v: read("records", []).length, l: "VAULT_ITEMS" },
    ambulance: { v: vehicles.filter((v) => v.status === "Available").length, l: "VEHICLES_FREE" },
  };
}
