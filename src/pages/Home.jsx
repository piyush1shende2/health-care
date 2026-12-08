import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Card, Donut, Bars, Badge } from "../components/ui.jsx";
import useStore from "../hooks/useStore.js";
import VideoBg from "../components/VideoBg.jsx";
import Reel from "../components/Reel.jsx";
import { VIDEOS } from "../data/videos.js";
import { HELPLINES, callHref, pretty } from "../data/helplines.js";

const SUGGEST = ["Cardiologist near me", "Hospital with ICU", "Blood bank near me", "Medicine delivery",
  "Wheelchair rental", "Doctor for my child", "Document assistance centre"];

const MODULES = [
  ["🚑", "Emergency", "Call 112, share location, report an incident.", "/emergency"],
  ["☎️", "Emergency Numbers", "Every emergency and helpline number in one place.", "/helplines"],
  ["🏃", "Fitness & Wellbeing", "Track activity, plan workouts, breathe and rest.", "/fitness"],
  ["💚", "Organ & Tissue Donation", "Learn, decide and tell your family, with care.", "/donation"],
  ["🕊️", "Funeral & Memorial", "Gentle guidance and support for families.", "/funeral"],
  ["🩺", "Find Healthcare", "Doctors, hospitals, labs and blood banks.", "/find"],
  ["🌾", "Rural Access", "Offline assisted registration and sync.", "/rural"],
  ["📄", "Document Assistance", "Track applications for certificates.", "/documents"],
  ["💊", "Marketplace", "Medicines, equipment and rentals.", "/marketplace"],
  ["🩸", "Blood Donors", "Register as a donor or request blood.", "/blood"],
  ["🤝", "Community", "Health camps, NGOs and volunteers.", "/community"],
  ["🎓", "Education & Careers", "Healthcare jobs and training.", "/careers"],
  ["📈", "Business Network", "Startups, founders and investors.", "/business"],
  ["💬", "Healthcare Network", "Connections and secure messages.", "/network"],
  ["🗂️", "Medical Records", "Consent-based record vault.", "/records"],
  ["🚨", "Ambulance Desk", "Provider view of incidents and vehicles.", "/ambulance"],
];

export default function Home() {
  const nav = useNavigate();
  const [q, setQ] = useState("");
  const [appts] = useStore("appts", []);
  const [incidents] = useStore("incidents", []);
  const [rural] = useStore("rural", []);
  const [apps] = useStore("docapps", []);
  const [orders] = useStore("orders", []);
  const [reqs] = useStore("bloodreqs", []);

  const synced = rural.filter((r) => r.status === "Synced").length;
  const syncPct = rural.length ? (synced / rural.length) * 100 : 0;

  function go(text) { nav(`/find?q=${encodeURIComponent(text)}`); }

  return (
    <>
      <section className="wrap hero">
        <div>
          <div className="eyebrow">ONE ECOSYSTEM · EVERY PERSON IN INDIA</div>
          <h1>Healthcare, emergency help and public services in one place.</h1>
          <p className="sub">Find care, get documents assisted, reach emergency services and connect with the people who keep communities healthy, even without a smartphone.</p>
          <form className="searchbar" onSubmit={(e) => { e.preventDefault(); go(q); }}>
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Try: Cardiologist near me" aria-label="Universal search" />
            <button className="btn">Search</button>
          </form>
          <div className="chips">{SUGGEST.map((s) => <button key={s} className="chip" onClick={() => go(s)}>{s}</button>)}</div>
        </div>
        <div className="heroart">
          <VideoBg clip={VIDEOS.hero} className="herovid" />
          <div className="floatcard">
            <div><b>Emergency?</b><br /><small>Official number, no login needed</small></div>
            <a className="btn red" href="tel:112">Call 112</a>
          </div>
        </div>
      </section>

      <div className="wrap sec">
        <h2>Emergency numbers <Badge tone="red">TAP TO CALL</Badge></h2>
        <div className="topnums">
          {HELPLINES.filter((h) => h.top).map((h) => <a key={h.id} href={callHref(h.n)} className="topnum"><b>{pretty(h.n)}</b><small>{h.name}</small></a>)}
          <Link to="/helplines" className="topnum more"><b>All →</b><small>Every helpline in India</small></Link>
        </div>
      </div>

      <div className="wrap sec">
        <h2>Health stories <Badge tone="blue">TAP TO WATCH</Badge></h2>
        <Reel />
      </div>

      <div className="wrap sec">
        <h2>Everything connected, one account</h2>
        <div className="g3">
          {MODULES.map(([ic, t, d, to]) => (
            <Link key={to} to={to} className="card mod">
              <div className="modvid"><VideoBg clip={VIDEOS[to.slice(1)]} /></div>
              <div className="modbody"><span className="ic">{ic}</span><h3>{t}</h3><p>{d}</p></div>
            </Link>
          ))}
        </div>
      </div>

      <div className="wrap sec">
        <h2>Activity on this device <Badge tone="amber">SIMULATION</Badge></h2>
        <div className="g2">
          <Card title="Records created while you try the modules">
            <Bars data={[
              { label: "Appts", value: appts.length }, { label: "Incidents", value: incidents.length },
              { label: "Rural", value: rural.length }, { label: "Docs", value: apps.length },
              { label: "Orders", value: orders.length }, { label: "Blood", value: reqs.length },
            ]} />
          </Card>
          <Card title="Rural registrations synced">
            <div className="row" style={{ gap: 24 }}>
              <Donut value={syncPct} label="synced" />
              <p className="sub" style={{ margin: 0, fontSize: 14 }}>
                {rural.length ? `${synced} of ${rural.length} offline registrations have synced.` : "No offline registrations yet. Try Rural Access."}
              </p>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
