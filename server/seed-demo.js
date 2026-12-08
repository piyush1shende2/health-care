// DEMO DATA ONLY. Run while the server is up (npm run server):  node server/seed-demo.js
// Creates clearly labelled demo accounts (password below) with profiles in different states for trying the admin console.
const base = process.env.API || "http://localhost:4000/api/v1", PW = "Demo!Pass#2026";
const call = async (m, u, b, t) => (await fetch(base + u, { method: m, headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect", ...(t ? { Authorization: "Bearer " + t } : {}) }, body: b ? JSON.stringify(b) : undefined })).json();
const roles = Object.fromEntries((await call("GET", "/roles")).categories.flatMap((c) => c.roles).map((r) => [r.slug, r]));
const people = [["DEMO Asha Patil", "patient", "organ-donor"], ["DEMO Dr Ravi Kulkarni", "general-physician", "patient"], ["DEMO Meera Joshi", "medical-student"], ["DEMO Imran Sheikh", "yoga-instructor", "blood-donor"]];
let i = 0;
for (const [name, ...slugs] of people) {
  i++; const r = await call("POST", "/auth/register", { full_name: name, mobile: `90000000${String(10 + i)}`, email: `demo${i}@example.test`, password: PW, confirm_password: PW, consent_privacy: true, country: "India", state: "Maharashtra", district: "Nagpur" });
  if (!r.access_token) { console.log(name, "->", r.error?.message); continue; }
  await call("POST", "/users/me/roles", { role_ids: slugs.map((s) => roles[s].id) }, r.access_token);
  console.log("Created", name, "(DEMO) – sign in with", `demo${i}@example.test`, "/", PW);
}
