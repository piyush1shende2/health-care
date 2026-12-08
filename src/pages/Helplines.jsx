import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Card, Badge, Note, Empty } from "../components/ui.jsx";
import useStore from "../hooks/useStore.js";
import { HELPLINES, HELPLINE_GROUPS, SCOPE_LABEL, REVIEWED, callHref, pretty } from "../data/helplines.js";

const TONE = { all: "green", most: "blue", state: "amber", dept: "grey" };

export default function Helplines() {
  const [q, setQ] = useState("");
  const [group, setGroup] = useState("All");
  const [mine, setMine] = useStore("mynumbers", []);
  const [copied, setCopied] = useState("");
  const [add, setAdd] = useState({ name: "", n: "" });

  const list = useMemo(() => {
    const t = q.trim().toLowerCase();
    return HELPLINES.filter((h) => (group === "All" || h.group === group) &&
      (!t || `${h.n} ${h.name} ${h.d} ${h.group}`.toLowerCase().includes(t)));
  }, [q, group]);

  async function copy(n) {
    try { await navigator.clipboard.writeText(n); setCopied(n); setTimeout(() => setCopied(""), 1500); } catch { /* clipboard blocked */ }
  }
  function addMine(e) {
    e.preventDefault();
    if (!add.name.trim() || !/^[0-9+\-\s]{3,16}$/.test(add.n.trim())) return;
    setMine([...mine, { id: Date.now(), name: add.name.trim(), n: add.n.trim() }]);
    setAdd({ name: "", n: "" });
  }

  return (
    <Page eyebrow="EMERGENCY NUMBERS · INDIA" title="Every emergency number, one tap away"
      sub="Not sure which number? Call 112. It is free from any phone and connects police, fire, ambulance, women and child help.">
      <a className="sos" href="tel:112">CALL 112 · NATIONAL EMERGENCY</a>

      <div className="topnums">
        {HELPLINES.filter((h) => h.top && h.id !== "112").map((h) => (
          <a key={h.id} href={callHref(h.n)} className="topnum"><b>{pretty(h.n)}</b><small>{h.name}</small></a>
        ))}
      </div>

      <div className="card" style={{ marginTop: 22 }}>
        <div className="row">
          <input style={{ flex: 1, minWidth: 200 }} value={q} onChange={(e) => setQ(e.target.value)} aria-label="Search emergency numbers"
            placeholder="Search by service or number: ambulance, women, 1930…" />
        </div>
        <div className="chips">
          {["All", ...HELPLINE_GROUPS].map((g) => (
            <button key={g} className={`chip ${group === g ? "on" : ""}`} onClick={() => setGroup(g)}>{g}</button>
          ))}
        </div>
      </div>

      <div className="g3" style={{ marginTop: 18 }}>
        {list.map((h) => (
          <section key={h.id} className="card hl">
            <div className="row between"><Badge tone={TONE[h.scope]}>{SCOPE_LABEL[h.scope]}</Badge><small className="muted">{h.hours}</small></div>
            <h3 style={{ marginTop: 10 }}>{h.name}</h3>
            <div className="hlnum">{pretty(h.n)}</div>
            <p className="hld">{h.d}</p>
            <div className="row">
              <a className="btn sm red" href={callHref(h.n)}>Call {pretty(h.n)}</a>
              {h.alt && <a className="btn sm ghost" href={callHref(h.alt)}>{pretty(h.alt)}</a>}
              <button className="btn sm ghost" onClick={() => copy(h.n)}>{copied === h.n ? "Copied" : "Copy"}</button>
            </div>
          </section>
        ))}
        {list.length === 0 && <Empty>No number matches. If it is an emergency, call 112.</Empty>}
      </div>

      <div className="g2" style={{ marginTop: 22 }}>
        <Card title="My local numbers" right={<Badge tone="blue">Saved on this device</Badge>}>
          <p className="sub" style={{ fontSize: 13, marginTop: 0 }}>Add your nearest hospital, ambulance operator, doctor or family. Local numbers are not the same everywhere, so only you can fill these in.</p>
          <form className="row" onSubmit={addMine} style={{ marginTop: 10 }}>
            <input style={{ flex: 2, minWidth: 140 }} placeholder="Name (e.g. Nearest hospital)" value={add.name} onChange={(e) => setAdd({ ...add, name: e.target.value })} />
            <input style={{ flex: 1, minWidth: 110 }} placeholder="Number" inputMode="tel" value={add.n} onChange={(e) => setAdd({ ...add, n: e.target.value })} />
            <button className="btn sm">Add</button>
          </form>
          {mine.length === 0 && <Empty>Nothing saved yet.</Empty>}
          {mine.map((m) => (
            <div className="item row between" key={m.id}>
              <div><b>{m.name}</b><small>{m.n}</small></div>
              <div className="row"><a className="btn sm red" href={callHref(m.n)}>Call</a>
                <button className="btn sm ghost" onClick={() => setMine(mine.filter((x) => x.id !== m.id))} aria-label={`Remove ${m.name}`}>Remove</button></div>
            </div>
          ))}
        </Card>
        <Card title="Before you call">
          <ul style={{ paddingLeft: 18 }} className="stack">
            <li>Say where you are: village, landmark, road and the nearest town.</li>
            <li>Say what happened and how many people need help.</li>
            <li>Stay on the line until the operator says you can hang up.</li>
            <li>No balance, no SIM or no signal? 112 can still be tried from most phones.</li>
          </ul>
          <Note>Numbers last reviewed {REVIEWED} from public sources. Some depend on your state or are run by a specific agency, and hours can change. When unsure, dial 112. Want to practise reporting? <Link to="/emergency" style={{ textDecoration: "underline" }}>Try the simulation</Link>.</Note>
        </Card>
      </div>
    </Page>
  );
}
