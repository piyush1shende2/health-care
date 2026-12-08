import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { PEOPLE, RECORD_TYPES } from "../data/sample.js";

export default function Records() {
  const [records, setRecords] = useStore("records", []);
  const [consent, setConsent] = useStore("consent", {});
  const [audit, setAudit] = useStore("audit", []);
  const [title, setTitle] = useState("");
  const [type, setType] = useState(RECORD_TYPES[0]);
  const [err, setErr] = useState("");

  function add(e) {
    e.preventDefault();
    if (!title.trim()) return setErr("Give the record a title.");
    setErr("");
    setRecords([{ id: uid("REC"), title: title.trim(), type, at: stamp() }, ...records]);
    setAudit([{ t: stamp(), s: `You added "${title.trim()}" (${type})` }, ...audit]);
    setTitle("");
  }
  function toggle(person, t) {
    const cur = consent[person.id] || [];
    const on = cur.includes(t);
    setConsent({ ...consent, [person.id]: on ? cur.filter((x) => x !== t) : [...cur, t] });
    setAudit([{ t: stamp(), s: `${on ? "Revoked" : "Granted"} ${person.name} access to ${t}` }, ...audit]);
  }

  return (
    <Page eyebrow="MEDICAL RECORD VAULT" title="Your records. Your consent."
      sub="Being connected to someone never gives them your records. You grant access per record type and can revoke it any time.">
      <div className="g2">
        <div className="stack">
          <Card title="Add a record (title only in this simulation)">
            <form className="stack" onSubmit={add}>
              <div className="formgrid">
                <Field label="Title"><input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="e.g. Blood test, Nov 2026" /></Field>
                <Field label="Type"><select value={type} onChange={(e) => setType(e.target.value)}>{RECORD_TYPES.map((r) => <option key={r}>{r}</option>)}</select></Field>
              </div>
              {err && <p className="err">{err}</p>}
              <button className="btn">Add to vault</button>
              <Note>Do not enter real medical details here. Files are not uploaded in this demo.</Note>
            </form>
          </Card>
          <Card title="My vault">
            {records.length === 0 && <Empty>The vault is empty.</Empty>}
            {records.map((r) => (
              <div className="item row between" key={r.id}>
                <div><b>{r.title}</b><small>{r.at}</small></div>
                <div className="row"><Badge tone="grey">{r.type}</Badge><button className="btn ghost sm" onClick={() => setRecords(records.filter((x) => x.id !== r.id))}>Delete</button></div>
              </div>
            ))}
          </Card>
        </div>
        <div className="stack">
          <Card title="Who can see what" right={<Badge tone="amber">SIMULATION</Badge>}>
            {PEOPLE.map((p) => (
              <div className="item" key={p.id}>
                <b>{p.name}</b><small>{p.role}</small>
                <div className="chips" style={{ marginTop: 8 }}>
                  {RECORD_TYPES.map((t) => <button key={t} className={`chip ${(consent[p.id] || []).includes(t) ? "on" : ""}`} onClick={() => toggle(p, t)}>{t}</button>)}
                </div>
              </div>
            ))}
          </Card>
          <Card title="Access log">
            {audit.length === 0 && <Empty>No activity yet.</Empty>}
            {audit.slice(0, 12).map((a, i) => <small key={i} style={{ display: "block", padding: "3px 0" }}>{a.t}: {a.s}</small>)}
          </Card>
        </div>
      </div>
    </Page>
  );
}
