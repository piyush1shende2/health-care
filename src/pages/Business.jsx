import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { STARTUPS } from "../data/sample.js";

export default function Business() {
  const [enq, setEnq] = useStore("enquiries", []);
  const [f, setF] = useState({ to: STARTUPS[0].id, from: "", msg: "", meet: "" });
  const [err, setErr] = useState("");

  function send(e) {
    e.preventDefault();
    if (!f.from.trim() || !f.msg.trim()) return setErr("Your name and a message are required.");
    setErr("");
    setEnq([{ id: uid("ENQ"), startup: STARTUPS.find((s) => s.id === f.to).name, from: f.from.trim(), msg: f.msg.trim(), meet: f.meet, at: stamp() }, ...enq]);
    setF({ ...f, msg: "", meet: "" });
  }

  return (
    <Page eyebrow="BUSINESS NETWORK" title="Startups, founders and investors"
      sub="Startups are fictional samples. Nothing here is investment advice or a funding offer.">
      <div className="g2">
        <Card title="Startup profiles">
          {STARTUPS.map((s) => (
            <div className="item" key={s.id}>
              <div className="row between"><b>{s.name}</b><Badge tone="blue">{s.stage}</Badge></div>
              <small>{s.pitch}</small><small>{s.ask}</small>
              <button className="btn ghost sm" style={{ marginTop: 8 }} onClick={() => setF({ ...f, to: s.id })}>Send enquiry</button>
            </div>
          ))}
        </Card>
        <div className="stack">
          <Card title="Secure enquiry and meeting request">
            <form className="stack" onSubmit={send}>
              <Field label="Startup"><select value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })}>{STARTUPS.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}</select></Field>
              <Field label="Your name / firm"><input value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /></Field>
              <Field label="Message"><textarea rows="3" value={f.msg} onChange={(e) => setF({ ...f, msg: e.target.value })} /></Field>
              <Field label="Preferred meeting date (optional)"><input type="date" value={f.meet} onChange={(e) => setF({ ...f, meet: e.target.value })} /></Field>
              {err && <p className="err">{err}</p>}
              <button className="btn">Send</button>
            </form>
          </Card>
          <Card title="Sent enquiries" right={<Badge tone="amber">SIMULATION</Badge>}>
            {enq.length === 0 && <Empty>None yet.</Empty>}
            {enq.map((x) => <div className="item" key={x.id}><b>To {x.startup}</b><small>{x.msg}{x.meet && ` · meeting ${x.meet}`}</small><small>{x.at}</small></div>)}
            <Note>Founders do not receive these in this simulation.</Note>
          </Card>
        </div>
      </div>
    </Page>
  );
}
