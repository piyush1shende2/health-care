import { useEffect, useState } from "react";
import { userApi } from "./api.js";

const ICONS = { stethoscope: "🩺", graduation: "🎓", hospital: "🏥", siren: "🚨", village: "🏘️", dumbbell: "🏋️", heart: "❤️", flower: "🌼", pill: "💊", droplet: "🩸", shield: "🛡️", briefcase: "💼", users: "👥" };

// Searchable multi-select. The catalogue is loaded from the server (admins edit it), never hard-coded here.
export default function RolePicker({ selected, onChange, exclude = [] }) {
  const [cats, setCats] = useState(null), [q, setQ] = useState(""), [err, setErr] = useState("");
  useEffect(() => { userApi.get("/roles").then((r) => setCats(r.categories)).catch((e) => setErr(e.message)); }, []);
  const toggle = (id) => onChange(selected.includes(id) ? selected.filter((x) => x !== id) : [...selected, id]);
  if (err) return <p className="empty">{err}</p>;
  if (!cats) return <p className="empty">Loading roles…</p>;
  const needle = q.trim().toLowerCase();
  return (
    <div>
      <input type="search" placeholder="Search roles, e.g. doctor, donor, ambulance" value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search roles" />
      <p className="sub" style={{ fontSize: 13 }}>{selected.length} selected</p>
      {cats.map((c) => {
        const roles = c.roles.filter((r) => !exclude.includes(r.id) && (!needle || (r.name + " " + r.description + " " + c.name).toLowerCase().includes(needle)));
        if (!roles.length) return null;
        return (
          <section key={c.slug} className="rolecat">
            <h4>{ICONS[c.icon] || "•"} {c.name}</h4>
            <div className="rolegrid">
              {roles.map((r) => (
                <label key={r.id} className={`roleopt ${selected.includes(r.id) ? "on" : ""}`}>
                  <input type="checkbox" checked={selected.includes(r.id)} onChange={() => toggle(r.id)} />
                  <span><b>{r.name}</b><small>{r.description}</small>{r.requires_verification && <em>Needs verification</em>}</span>
                </label>
              ))}
            </div>
          </section>
        );
      })}
    </div>
  );
}
