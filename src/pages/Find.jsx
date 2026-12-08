import { useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid } from "../hooks/useStore.js";
import { PROVIDERS } from "../data/sample.js";

const STOP = ["near", "me", "my", "in", "for", "a", "the", "with", "of"];
const CATS = ["All", "Doctor", "Hospital", "Lab", "Blood bank", "Pharmacy", "Document centre"];

export default function Find() {
  const [sp] = useSearchParams();
  const [q, setQ] = useState(sp.get("q") || "");
  const [cat, setCat] = useState("All");
  const [verified, setVerified] = useState(false);
  const [openNow, setOpenNow] = useState(false);
  const [km, setKm] = useState(50);
  const [date, setDate] = useState("");
  const [err, setErr] = useState("");
  const [appts, setAppts] = useStore("appts", []);

  const words = q.toLowerCase().split(/\s+/).filter((w) => w && !STOP.includes(w));
  const list = PROVIDERS.filter((p) => {
    const hay = [p.name, p.type, p.speciality, p.city, ...p.tags].join(" ").toLowerCase();
    return words.every((w) => hay.includes(w)) && (cat === "All" || p.type === cat)
      && (!verified || p.verified) && (!openNow || p.open) && p.km <= km;
  });

  function book(p) {
    if (!date) { setErr("Choose a preferred date first."); return; }
    setErr("");
    setAppts([{ id: uid("APT"), provider: p.name, type: p.type, date, status: "Requested (simulated)" }, ...appts]);
  }

  return (
    <Page eyebrow="FIND HEALTHCARE" title="Search doctors, hospitals, labs and more"
      sub="Results are fictional sample providers. Search only matches provider details, never personal medical data.">
      <div className="g2">
        <div className="stack">
          <Card>
            <div className="formgrid">
              <Field label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cardiologist near me" /></Field>
              <Field label="Category"><select value={cat} onChange={(e) => setCat(e.target.value)}>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
              <Field label={`Distance: up to ${km} km`}><input type="range" min="1" max="50" value={km} onChange={(e) => setKm(+e.target.value)} /></Field>
              <Field label="Preferred date"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></Field>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <label className="check"><input type="checkbox" checked={verified} onChange={(e) => setVerified(e.target.checked)} />Verified only</label>
              <label className="check"><input type="checkbox" checked={openNow} onChange={(e) => setOpenNow(e.target.checked)} />Open now</label>
            </div>
            {err && <p className="err" style={{ marginTop: 10 }}>{err}</p>}
          </Card>
          <Card title={`${list.length} result${list.length === 1 ? "" : "s"}`}>
            {list.length === 0 && <Empty>No sample providers match. Try fewer words or a larger distance.</Empty>}
            {list.map((p) => (
              <div className="item row between" key={p.id}>
                <div>
                  <b>{p.name}</b>
                  <small>{p.speciality} · {p.city} · {p.km} km</small>
                  <div className="row" style={{ marginTop: 6 }}>
                    <Badge tone="grey">{p.type}</Badge>
                    {p.verified ? <Badge tone="green">Verified</Badge> : <Badge tone="amber">Verification pending</Badge>}
                    <Badge tone={p.open ? "green" : "grey"}>{p.open ? "Open" : "Closed"}</Badge>
                  </div>
                </div>
                {(p.type === "Doctor" || p.type === "Hospital" || p.type === "Lab") && <button className="btn sm" onClick={() => book(p)}>Request appointment</button>}
              </div>
            ))}
          </Card>
        </div>
        <Card title="My appointment requests" right={<Badge tone="amber">SIMULATION</Badge>}>
          {appts.length === 0 && <Empty>No requests yet.</Empty>}
          {appts.map((a) => (
            <div className="item row between" key={a.id}>
              <div><b>{a.provider}</b><small>{a.date} · {a.id}</small><Badge tone="amber">{a.status}</Badge></div>
              <button className="btn ghost sm" onClick={() => setAppts(appts.filter((x) => x.id !== a.id))}>Cancel</button>
            </div>
          ))}
          <Note>No clinic receives these requests. In the real system the doctor would be notified and confirm.</Note>
        </Card>
      </div>
    </Page>
  );
}
