import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { BLOOD_GROUPS, DONOR_FOR, SEED_DONORS } from "../data/sample.js";

export default function Blood() {
  const [donors, setDonors] = useStore("donors", SEED_DONORS);
  const [reqs, setReqs] = useStore("bloodreqs", []);
  const [d, setD] = useState({ name: "", group: "O+", city: "", available: true });
  const [r, setR] = useState({ patient: "", group: "O+", units: 1, city: "" });
  const [e1, setE1] = useState("");
  const [e2, setE2] = useState("");

  function addDonor(e) {
    e.preventDefault();
    if (!d.name.trim() || !d.city.trim()) return setE1("Name and city are required.");
    setE1("");
    setDonors([{ ...d, id: uid("DON"), name: d.name.trim(), city: d.city.trim() }, ...donors]);
    setD({ name: "", group: "O+", city: "", available: true });
  }
  function addReq(e) {
    e.preventDefault();
    if (!r.patient.trim() || !r.city.trim()) return setE2("Patient name and city are required.");
    setE2("");
    setReqs([{ ...r, id: uid("REQ"), patient: r.patient.trim(), city: r.city.trim(), at: stamp(), notified: 0 }, ...reqs]);
    setR({ patient: "", group: "O+", units: 1, city: "" });
  }
  const matches = (q) => donors.filter((x) => x.available && DONOR_FOR[q.group].includes(x.group) && x.city.toLowerCase() === q.city.toLowerCase());
  const notify = (q) => setReqs(reqs.map((x) => (x.id === q.id ? { ...x, notified: matches(q).length } : x)));
  const up = (setter, obj) => (k) => (ev) => setter({ ...obj, [k]: ev.target.type === "checkbox" ? ev.target.checked : ev.target.value });
  const sd = up(setD, d), sr = up(setR, r);

  return (
    <Page eyebrow="BLOOD & PLASMA DONORS" title="Find a donor, or become one"
      sub="Donor contact details are never shown publicly. Matching uses blood group compatibility and city only.">
      <div className="g2">
        <div className="stack">
          <Card title="Register as a donor">
            <form className="stack" onSubmit={addDonor}>
              <div className="formgrid">
                <Field label="Name"><input value={d.name} onChange={sd("name")} /></Field>
                <Field label="City"><input value={d.city} onChange={sd("city")} /></Field>
                <Field label="Blood group"><select value={d.group} onChange={sd("group")}>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
              </div>
              <label className="check"><input type="checkbox" checked={d.available} onChange={sd("available")} />Available to donate now</label>
              {e1 && <p className="err">{e1}</p>}
              <button className="btn">Register donor</button>
            </form>
          </Card>
          <Card title="Registered donors" right={<Badge tone="amber">Includes sample donors</Badge>}>
            {donors.map((x) => (
              <div className="item row between" key={x.id}>
                <div><b>{x.name}</b><small>{x.city}</small></div>
                <div className="row"><Badge tone="red">{x.group}</Badge><Badge tone={x.available ? "green" : "grey"}>{x.available ? "Available" : "Unavailable"}</Badge></div>
              </div>
            ))}
          </Card>
        </div>
        <div className="stack">
          <Card title="Request blood">
            <form className="stack" onSubmit={addReq}>
              <div className="formgrid">
                <Field label="Patient name"><input value={r.patient} onChange={sr("patient")} /></Field>
                <Field label="City"><input value={r.city} onChange={sr("city")} /></Field>
                <Field label="Blood group needed"><select value={r.group} onChange={sr("group")}>{BLOOD_GROUPS.map((g) => <option key={g}>{g}</option>)}</select></Field>
                <Field label="Units"><input type="number" min="1" value={r.units} onChange={sr("units")} /></Field>
              </div>
              {e2 && <p className="err">{e2}</p>}
              <button className="btn">Create request</button>
            </form>
          </Card>
          <Card title="My requests">
            {reqs.length === 0 && <Empty>No requests yet.</Empty>}
            {reqs.map((q) => (
              <div className="item" key={q.id}>
                <div className="row between"><b>{q.patient} needs {q.units} unit(s) of {q.group}</b><Badge tone="blue">{q.city}</Badge></div>
                <small>{matches(q).length} compatible available donor(s) in {q.city}</small>
                <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => notify(q)}>Alert matching donors (simulated)</button>
                {q.notified > 0 && <small className="okmsg">Simulated alert for {q.notified} donor(s). No SMS was sent.</small>}
              </div>
            ))}
            <Note>Real alerts need an SMS or push provider and donor consent. Hospitals should confirm medical suitability.</Note>
          </Card>
        </div>
      </div>
    </Page>
  );
}
