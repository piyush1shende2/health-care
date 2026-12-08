import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { JOBS, COURSES } from "../data/sample.js";

export default function Careers() {
  const [type, setType] = useState("All");
  const [q, setQ] = useState("");
  const [name, setName] = useState("");
  const [err, setErr] = useState("");
  const [apps, setApps] = useStore("jobapps", []);
  const [enrolled, setEnrolled] = useStore("courses", []);

  const list = JOBS.filter((j) => (type === "All" || j.type === type) && (j.title + j.org + j.city).toLowerCase().includes(q.toLowerCase()));

  function apply(j) {
    if (!name.trim()) return setErr("Enter your name above before applying.");
    if (apps.some((a) => a.jobId === j.id && a.name === name.trim())) return setErr("You already applied to this role.");
    setErr("");
    setApps([{ id: uid("APP"), jobId: j.id, title: j.title, org: j.org, name: name.trim(), at: stamp(), status: "Submitted (simulated)" }, ...apps]);
  }

  return (
    <Page eyebrow="EDUCATION & EMPLOYMENT" title="Healthcare jobs, internships and training" sub="Listings are fictional samples.">
      <div className="g2">
        <div className="stack">
          <Card>
            <div className="formgrid">
              <Field label="Your name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="nurse, Nagpur…" /></Field>
              <Field label="Type"><select value={type} onChange={(e) => setType(e.target.value)}><option>All</option><option>Job</option><option>Internship</option></select></Field>
            </div>
            {err && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
          </Card>
          <Card title="Openings">
            {list.length === 0 && <Empty>No openings match.</Empty>}
            {list.map((j) => (
              <div className="item row between" key={j.id}>
                <div><b>{j.title}</b><small>{j.org} · {j.city}</small><Badge tone="blue">{j.type}</Badge></div>
                <button className="btn sm" onClick={() => apply(j)}>Apply</button>
              </div>
            ))}
          </Card>
        </div>
        <div className="stack">
          <Card title="My applications">
            {apps.length === 0 && <Empty>No applications yet.</Empty>}
            {apps.map((a) => <div className="item" key={a.id}><b>{a.title}</b><small>{a.org} · {a.name} · {a.at}</small><Badge tone="amber">{a.status}</Badge></div>)}
            <Note>Employers do not receive these applications in this simulation.</Note>
          </Card>
          <Card title="Training and certification">
            {COURSES.map((c) => (
              <div className="item row between" key={c.id}>
                <div><b>{c.title}</b><small>{c.by}</small></div>
                <button className={`btn sm ${enrolled.includes(c.id) ? "ghost" : ""}`} onClick={() => setEnrolled(enrolled.includes(c.id) ? enrolled.filter((x) => x !== c.id) : [...enrolled, c.id])}>
                  {enrolled.includes(c.id) ? "Enrolled ✓" : "Enrol"}
                </button>
              </div>
            ))}
          </Card>
        </div>
      </div>
    </Page>
  );
}
