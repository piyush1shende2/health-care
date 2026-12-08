import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { CAMPS, NGOS } from "../data/sample.js";

export default function Community() {
  const [joined, setJoined] = useStore("camps", []);
  const [help, setHelp] = useStore("assist", []);
  const [vols, setVols] = useStore("volunteers", []);
  const [h, setH] = useState({ ngo: NGOS[0].id, need: "" });
  const [v, setV] = useState({ name: "", skill: "" });
  const [e1, setE1] = useState("");
  const [e2, setE2] = useState("");

  const toggle = (id) => setJoined(joined.includes(id) ? joined.filter((x) => x !== id) : [...joined, id]);
  function ask(e) {
    e.preventDefault();
    if (!h.need.trim()) return setE1("Describe the help needed.");
    setE1("");
    setHelp([{ id: uid("AST"), ngo: NGOS.find((n) => n.id === h.ngo).name, need: h.need.trim(), at: stamp() }, ...help]);
    setH({ ...h, need: "" });
  }
  function volunteer(e) {
    e.preventDefault();
    if (!v.name.trim()) return setE2("Name is required.");
    setE2("");
    setVols([{ id: uid("VOL"), ...v, name: v.name.trim() }, ...vols]);
    setV({ name: "", skill: "" });
  }

  return (
    <Page eyebrow="COMMUNITY PROGRAMMES" title="Health camps, NGOs and volunteers"
      sub="Camps and organisations here are fictional samples.">
      <div className="g2">
        <div className="stack">
          <Card title="Upcoming health camps">
            {CAMPS.map((c) => (
              <div className="item row between" key={c.id}>
                <div><b>{c.name}</b><small>{c.place} · {c.date}</small></div>
                <button className={`btn sm ${joined.includes(c.id) ? "ghost" : ""}`} onClick={() => toggle(c.id)}>{joined.includes(c.id) ? "Interested ✓" : "I'm interested"}</button>
              </div>
            ))}
          </Card>
          <Card title="Volunteer sign-up">
            <form className="stack" onSubmit={volunteer}>
              <div className="formgrid">
                <Field label="Name"><input value={v.name} onChange={(e) => setV({ ...v, name: e.target.value })} /></Field>
                <Field label="Skill (nurse, driver, teacher…)"><input value={v.skill} onChange={(e) => setV({ ...v, skill: e.target.value })} /></Field>
              </div>
              {e2 && <p className="err">{e2}</p>}
              <button className="btn">Sign up</button>
              {vols.map((x) => <small key={x.id}>✓ {x.name} {x.skill && `(${x.skill})`}</small>)}
            </form>
          </Card>
        </div>
        <div className="stack">
          <Card title="NGO programmes">
            {NGOS.map((n) => <div className="item" key={n.id}><b>{n.name}</b><small>{n.programme}</small></div>)}
          </Card>
          <Card title="Request assistance" right={<Badge tone="amber">SIMULATION</Badge>}>
            <form className="stack" onSubmit={ask}>
              <Field label="NGO"><select value={h.ngo} onChange={(e) => setH({ ...h, ngo: e.target.value })}>{NGOS.map((n) => <option key={n.id} value={n.id}>{n.name}</option>)}</select></Field>
              <Field label="What help is needed?"><textarea rows="2" value={h.need} onChange={(e) => setH({ ...h, need: e.target.value })} /></Field>
              {e1 && <p className="err">{e1}</p>}
              <button className="btn">Send request</button>
            </form>
            {help.length === 0 && <Empty>No requests yet.</Empty>}
            {help.map((x) => <div className="item" key={x.id}><b>{x.ngo}</b><small>{x.need} · {x.id}</small><Badge tone="amber">Saved locally, not sent</Badge></div>)}
            <Note>No NGO receives these requests in this simulation.</Note>
          </Card>
        </div>
      </div>
    </Page>
  );
}
