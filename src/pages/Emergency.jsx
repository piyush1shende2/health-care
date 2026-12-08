import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";

const CATS = ["Medical", "Ambulance", "Fire", "Police", "Road accident", "Building rescue", "Disaster", "Flood",
  "Earthquake", "Missing person", "Women & child safety", "Poisoning", "Animal"];
const TIPS = [
  "Call 112 first. Stay calm and give your exact location.",
  "Heavy bleeding: press firmly on the wound with a clean cloth and keep pressing.",
  "Burns: cool with clean running water for 10 minutes. Do not apply ointments.",
  "Suspected neck or back injury: do not move the person unless there is immediate danger.",
  "Unresponsive and not breathing: tell the 112 operator, they can guide you step by step.",
];

export default function Emergency() {
  const [cat, setCat] = useState("");
  const [place, setPlace] = useState("");
  const [geo, setGeo] = useState(null);
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [incidents, setIncidents] = useStore("incidents", []);
  const [card, setCard] = useStore("medcard", { name: "", blood: "", allergies: "", contact: "" });
  const [saved, setSaved] = useState(false);

  function locate() {
    setErr("");
    if (!navigator.geolocation) { setErr("Location is not supported here. Type your location instead."); return; }
    setBusy(true);
    navigator.geolocation.getCurrentPosition(
      (p) => { setGeo(`${p.coords.latitude.toFixed(5)}, ${p.coords.longitude.toFixed(5)}`); setBusy(false); },
      () => { setErr("Location permission denied or unavailable. Type your location instead."); setBusy(false); },
      { timeout: 10000 }
    );
  }

  function report(e) {
    e.preventDefault();
    if (!cat) { setErr("Choose an emergency category."); return; }
    if (!place.trim() && !geo) { setErr("Add your location, by GPS or by typing it."); return; }
    setErr("");
    setIncidents([{ id: uid("INC"), cat, place: place.trim(), geo, desc: desc.trim(), status: "Reported",
      timeline: [{ t: stamp(), s: "Reported on this device (not sent to any agency)" }] }, ...incidents]);
    setCat(""); setPlace(""); setDesc("");
  }

  function confirm(id) {
    setIncidents(incidents.map((i) => i.id === id && i.status === "Reported"
      ? { ...i, status: "Accepted (simulated)", timeline: [...i.timeline, { t: stamp(), s: "Provider acceptance SIMULATED by you for training" }] } : i));
  }

  return (
    <Page eyebrow="EMERGENCY CENTRE" title="Get help now. No login needed."
      sub="This app is not an official dispatch system. For a real emergency, call 112 directly.">
      <a className="sos" href="tel:112">CALL 112</a>
      <div className="g2" style={{ marginTop: 22 }}>
        <div className="stack">
          <Card title="Report an incident (simulation)" right={<Badge tone="amber">SIMULATION</Badge>}>
            <form className="stack" onSubmit={report}>
              <div className="chips" style={{ marginTop: 0 }}>
                {CATS.map((c) => <button type="button" key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>)}
              </div>
              <div className="row">
                <button type="button" className="btn ghost sm" onClick={locate} disabled={busy}>{busy ? "Finding…" : "Use my location"}</button>
                {geo && <Badge tone="green">GPS: {geo}</Badge>}
              </div>
              <Field label="Or type village / landmark / address"><input value={place} onChange={(e) => setPlace(e.target.value)} /></Field>
              <Field label="What happened? (optional)"><textarea rows="2" value={desc} onChange={(e) => setDesc(e.target.value)} /></Field>
              {err && <p className="err">{err}</p>}
              <button className="btn">Save simulated report</button>
              <Note>This only saves a report on your device so you can practise the workflow. Nothing is sent. Never wait for this app in a real emergency.</Note>
            </form>
          </Card>
          <Card title="My simulated incidents">
            {incidents.length === 0 && <Empty>No incidents yet.</Empty>}
            {incidents.map((i) => (
              <div className="item" key={i.id}>
                <div className="row between"><b>{i.cat} · {i.id}</b><Badge tone={i.status === "Reported" ? "amber" : "green"}>{i.status}</Badge></div>
                <small>{i.place || i.geo}</small>
                {i.timeline.map((t, k) => <small key={k}>• {t.t}: {t.s}</small>)}
                {i.status === "Reported" && <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => confirm(i.id)}>Simulate provider acceptance</button>}
              </div>
            ))}
          </Card>
        </div>
        <div className="stack">
          <Card title="Medical emergency card" right={<Badge tone="blue">Saved on this device</Badge>}>
            <div className="stack">
              <div className="formgrid">
                <Field label="Name"><input value={card.name} onChange={(e) => { setCard({ ...card, name: e.target.value }); setSaved(false); }} /></Field>
                <Field label="Blood group"><input value={card.blood} onChange={(e) => { setCard({ ...card, blood: e.target.value }); setSaved(false); }} /></Field>
              </div>
              <Field label="Allergies / conditions to tell responders"><input value={card.allergies} onChange={(e) => { setCard({ ...card, allergies: e.target.value }); setSaved(false); }} /></Field>
              <Field label="Emergency contact (name and number)"><input value={card.contact} onChange={(e) => { setCard({ ...card, contact: e.target.value }); setSaved(false); }} /></Field>
              <button className="btn ghost" onClick={() => setSaved(true)}>Save card</button>
              {saved && <p className="okmsg">Saved on this device.</p>}
            </div>
          </Card>
          <Card title="Offline first-aid guidance"><ul style={{ paddingLeft: 18 }} className="stack">{TIPS.map((t) => <li key={t}>{t}</li>)}</ul>
            <Note>General guidance only, not a substitute for professional help.</Note>
          </Card>
        </div>
      </div>
    </Page>
  );
}
