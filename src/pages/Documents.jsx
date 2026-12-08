import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note, Stepper } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { DOC_TYPES, DOC_STEPS } from "../data/sample.js";

export default function Documents() {
  const [apps, setApps] = useStore("docapps", []);
  const [type, setType] = useState(DOC_TYPES[0]);
  const [name, setName] = useState("");
  const [by, setBy] = useState("");
  const [consent, setConsent] = useState(false);
  const [err, setErr] = useState("");

  function submit(e) {
    e.preventDefault();
    if (!name.trim()) return setErr("Applicant name is required.");
    if (!consent) return setErr("The applicant (or a person with lawful authority) must agree to this assistance.");
    setErr("");
    setApps([{ ref: uid("DOC"), type, name: name.trim(), by: by.trim() || "Self", step: 0,
      history: [{ t: stamp(), s: "Details collected" }] }, ...apps]);
    setName(""); setBy(""); setConsent(false);
  }
  function advance(ref) {
    setApps(apps.map((a) => a.ref === ref && a.step < DOC_STEPS.length - 1
      ? { ...a, step: a.step + 1, history: [...a.history, { t: stamp(), s: DOC_STEPS[a.step + 1] + " (simulated update)" }] } : a));
  }

  return (
    <Page eyebrow="DOCUMENT CREATION & RECOVERY CENTRE" title="We assist. Authorities issue."
      sub="Collect details, prepare the application, explain the steps and track progress. Only authorised government offices can issue or authenticate a certificate.">
      <div className="g2">
        <Card title="Start an application">
          <form className="stack" onSubmit={submit}>
            <Field label="Document"><select value={type} onChange={(e) => setType(e.target.value)}>{DOC_TYPES.map((d) => <option key={d}>{d}</option>)}</select></Field>
            <div className="formgrid">
              <Field label="Applicant name"><input value={name} onChange={(e) => setName(e.target.value)} /></Field>
              <Field label="Assisted by (optional)"><input value={by} onChange={(e) => setBy(e.target.value)} /></Field>
            </div>
            <label className="check"><input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />Applicant understands and agrees to this assistance</label>
            {err && <p className="err">{err}</p>}
            <button className="btn">Create application</button>
            <Note>This platform never creates an official certificate. The status updates below are simulated by you for practice.</Note>
          </form>
        </Card>
        <Card title="Applications" right={<Badge tone="amber">SIMULATION</Badge>}>
          {apps.length === 0 && <Empty>No applications yet.</Empty>}
          {apps.map((a) => (
            <div className="item" key={a.ref}>
              <div className="row between"><b>{a.type}</b><Badge tone={a.step === DOC_STEPS.length - 1 ? "green" : "blue"}>{a.ref}</Badge></div>
              <small>{a.name} · assisted by {a.by}</small>
              <Stepper steps={DOC_STEPS} current={a.step} />
              {a.step < DOC_STEPS.length - 1
                ? <button className="btn ghost sm" onClick={() => advance(a.ref)}>Simulate next authority update</button>
                : <small>The real certificate would be collected from, or downloaded from, the issuing authority.</small>}
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}
