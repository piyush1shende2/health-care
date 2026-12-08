import { useState } from "react";
import { Link } from "react-router-dom";
import { Page, Card, Badge, Field, Empty, Note, Stepper } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { TRADITIONS, ARRANGEMENTS, SITUATIONS, DOCS, DOC_NOTE, CHECKLIST, PROVIDERS, PROVIDER_CATS, SAMPLE_NOTE, REVIEW_NOTE } from "../data/funeral.js";

const TABS = ["First steps", "Plan with a guide", "Providers", "My plan", "Documents", "Memorial", "Support"];
const STEPS = ["Place", "Tradition", "Arrangement", "Contact", "Guidance"];

export default function Funeral() {
  const [tab, setTab] = useState("First steps");
  const [plan, setPlan] = useStore("fun_plan", null);
  const [enq, setEnq] = useStore("fun_enq", []);
  return (
    <Page eyebrow="FUNERAL & MEMORIAL SERVICES CENTRE" title="We are here to help, one step at a time"
      sub="Practical, gentle guidance for the first days. Take your time. If a death was sudden or unexplained, call 112 first.">
      <div className="chips tabs" role="tablist" style={{ marginTop: 0 }}>
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div style={{ marginTop: 18 }}>
        {tab === "First steps" && <First />}
        {tab === "Plan with a guide" && <Wizard plan={plan} setPlan={setPlan} go={setTab} />}
        {tab === "Providers" && <Providers enq={enq} setEnq={setEnq} />}
        {tab === "My plan" && <MyPlan plan={plan} setPlan={setPlan} enq={enq} go={setTab} />}
        {tab === "Documents" && <Docs />}
        {tab === "Memorial" && <Memorial />}
        {tab === "Support" && <Support />}
      </div>
    </Page>
  );
}

function First() {
  const [open, setOpen] = useState("hospital");
  return (
    <div className="stack">
      <div className="card urgentbox"><b>Unexpected, suspicious or unattended death?</b> Call <a href="tel:112">112</a> or police <a href="tel:100">100</a>. Do not move or disturb the body unless needed to save life. <Link to="/helplines" style={{ textDecoration: "underline" }}>All emergency numbers</Link></div>
      <div className="chips">{SITUATIONS.map((s) => <button key={s.id} className={`chip ${open === s.id ? "on" : ""}`} onClick={() => setOpen(s.id)}>{s.name}</button>)}</div>
      {SITUATIONS.filter((s) => s.id === open).map((s) => (
        <Card key={s.id} title={s.name} right={s.urgent ? <Badge tone="red">Official procedures apply</Badge> : null}>
          <ol style={{ paddingLeft: 18 }} className="stack">{s.steps.map((x) => <li key={x}>{x}</li>)}</ol>
          <Note>Procedures differ by state and municipality. Your hospital, doctor, local registrar or police station can confirm what applies to you.</Note>
        </Card>
      ))}
    </div>
  );
}

function Wizard({ plan, setPlan, go }) {
  const [step, setStep] = useState(0);
  const [f, setF] = useState(plan || { place: "", tradition: "", arrangement: "", name: "", phone: "" });
  const [err, setErr] = useState("");
  const t = TRADITIONS.find((x) => x.id === f.tradition);
  function next() {
    setErr("");
    if (step === 0 && !f.place.trim()) return setErr("Enter a city, town or village.");
    if (step === 2 && !f.arrangement) return setErr("Choose an option. 'Family consultation needed' is fine.");
    if (step === 3 && (!f.name.trim() || !/^[0-9+\-\s]{6,16}$/.test(f.phone.trim()))) return setErr("Add a contact name and a valid phone number.");
    setStep(step + 1);
  }
  function save() {
    const items = [...CHECKLIST.base, ...(CHECKLIST[f.arrangement] || [])].map((text) => ({ id: uid("C"), text, done: false }));
    setPlan({ ...f, id: uid("FP"), at: stamp(), items, access: [], memorial: false });
    go("My plan");
  }
  return (
    <div className="stack">
      <Stepper steps={STEPS} current={step} />
      <Card>
        {step === 0 && <Field label="Where will the arrangements be made? (city, town or village)"><input value={f.place} onChange={(e) => setF({ ...f, place: e.target.value })} /></Field>}
        {step === 1 && (
          <div className="stack"><b>Religious, cultural or personal preference (optional)</b>
            <div className="chips" style={{ marginTop: 0 }}>
              <button className={`chip ${!f.tradition ? "on" : ""}`} onClick={() => setF({ ...f, tradition: "" })}>Skip this</button>
              {TRADITIONS.map((x) => <button key={x.id} className={`chip ${f.tradition === x.id ? "on" : ""}`} onClick={() => setF({ ...f, tradition: x.id })}>{x.name}</button>)}
            </div><small className="muted">You do not need to choose a religion. Skipping is always fine.</small></div>
        )}
        {step === 2 && <div className="stack"><b>Type of arrangement</b><div className="chips" style={{ marginTop: 0 }}>{ARRANGEMENTS.map((a) => <button key={a} className={`chip ${f.arrangement === a ? "on" : ""}`} onClick={() => setF({ ...f, arrangement: a })}>{a}</button>)}</div></div>}
        {step === 3 && (<div className="formgrid"><Field label="Main family contact"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field><Field label="Phone"><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field></div>)}
        {step === 4 && (
          <div className="stack">
            <h3>Guidance for {f.place}</h3>
            {t ? <>
              <p><b>{t.name}:</b> {t.common}</p><p><b>Who to contact:</b> {t.who}</p><p>{t.notes}</p>
              <p className="warnmsg">{REVIEW_NOTE}</p>
            </> : <p>You chose a personal arrangement, so no religious guidance is shown. A service provider can help you plan a simple, dignified farewell.</p>}
            <p><b>Arrangement:</b> {f.arrangement}. Next, see providers and your checklist. Unsure about local requirements? Ask the municipal office or the facility.</p>
          </div>
        )}
        {err && <p className="err" style={{ marginTop: 8 }}>{err}</p>}
        <div className="row" style={{ marginTop: 14 }}>
          {step > 0 && <button className="btn ghost" onClick={() => setStep(step - 1)}>Back</button>}
          {step < 4 ? <button className="btn" onClick={next}>Continue</button> : <button className="btn" onClick={save}>Create my checklist</button>}
        </div>
      </Card>
    </div>
  );
}

function Providers({ enq, setEnq }) {
  const [cat, setCat] = useState("All");
  const [sel, setSel] = useState(null);
  const [msg, setMsg] = useState("");
  const list = PROVIDERS.filter((p) => cat === "All" || p.cat === cat);
  return (
    <div className="stack">
      <Note>{SAMPLE_NOTE}</Note>
      <div className="chips" style={{ marginTop: 0 }}>{["All", ...PROVIDER_CATS.filter((c) => c !== "Grief support")].map((c) => <button key={c} className={`chip ${cat === c ? "on" : ""}`} onClick={() => setCat(c)}>{c}</button>)}</div>
      <div className="g2">
        <div className="stack">
          {list.map((p) => (
            <Card key={p.id} title={p.name} right={<Badge tone="amber">SAMPLE · not verified</Badge>}>
              <p><Badge tone="grey">{p.type}</Badge> <small className="muted">{p.cat} · {p.area} · {p.lang}</small></p>
              {p.note && <small className="muted">{p.note}</small>}
              <div style={{ marginTop: 10 }}><button className="btn ghost sm" onClick={() => setSel(p)}>Send an enquiry</button></div>
            </Card>
          ))}
        </div>
        <div className="stack">
          {sel && (
            <Card title={`Enquiry to ${sel.name}`}>
              <form className="stack" onSubmit={(e) => { e.preventDefault(); setEnq([{ id: uid("ENQ"), pid: sel.id, name: sel.name, msg: msg.trim(), at: stamp(), status: "Saved (simulation, not sent)" }, ...enq]); setMsg(""); setSel(null); }}>
                <Field label="Your message"><textarea rows="3" value={msg} onChange={(e) => setMsg(e.target.value)} placeholder="Tell them what you need. Do not include medical details or the name of the person who has died." /></Field>
                <button className="btn">Save enquiry</button>
              </form>
              <Note>We share only what you write, never medical records or the name of the person who has died, unless you choose to.</Note>
            </Card>
          )}
          <Card title="My enquiries">{enq.length === 0 && <Empty>No enquiries yet.</Empty>}{enq.map((e) => <div className="item" key={e.id}><b>{e.name}</b><small>{e.at} · {e.status}</small>{e.msg}</div>)}</Card>
        </div>
      </div>
    </div>
  );
}

function MyPlan({ plan, setPlan, enq, go }) {
  const [rel, setRel] = useState({ name: "", role: "Can view" });
  if (!plan) return <Card><Empty>No plan yet.</Empty><button className="btn" onClick={() => go("Plan with a guide")}>Start the guided plan</button></Card>;
  const done = plan.items.filter((i) => i.done).length;
  const t = TRADITIONS.find((x) => x.id === plan.tradition);
  const upd = (p) => setPlan({ ...plan, ...p });
  return (
    <div className="g2">
      <Card title="Checklist" right={<Badge tone="blue">{done}/{plan.items.length} done</Badge>}>
        <div className="meter"><i style={{ width: `${(done / plan.items.length) * 100}%` }} /></div>
        <div className="stack" style={{ marginTop: 12 }}>
          {plan.items.map((i) => <label key={i.id} className="check"><input type="checkbox" checked={i.done} onChange={() => upd({ items: plan.items.map((x) => (x.id === i.id ? { ...x, done: !x.done } : x)) })} /><span style={i.done ? { textDecoration: "line-through", opacity: 0.6 } : null}>{i.text}</span></label>)}
        </div>
        <p style={{ marginTop: 14 }}><button className="btn ghost sm" onClick={() => window.print()}>Print checklist</button></p>
      </Card>
      <div className="stack">
        <Card title="Plan summary">
          <p><b>Place:</b> {plan.place}<br /><b>Preference:</b> {t ? t.name : "Personal / no religious preference"}<br /><b>Arrangement:</b> {plan.arrangement}<br /><b>Main contact:</b> {plan.name}, {plan.phone}<br /><b>Enquiries:</b> {enq.length}</p>
          <small className="muted">Estimated costs, bookings and appointments are recorded when real providers confirm them.</small>
        </Card>
        <Card title="Share planning access">
          <form className="row" onSubmit={(e) => { e.preventDefault(); if (!rel.name.trim()) return; upd({ access: [...plan.access, { id: uid("A"), ...rel }] }); setRel({ name: "", role: "Can view" }); }}>
            <input style={{ flex: 1, minWidth: 130 }} placeholder="Relative's name" value={rel.name} onChange={(e) => setRel({ ...rel, name: e.target.value })} aria-label="Relative's name" />
            <select value={rel.role} onChange={(e) => setRel({ ...rel, role: e.target.value })} aria-label="Permission"><option>Can view</option><option>Can edit</option></select>
            <button className="btn sm">Add</button>
          </form>
          {plan.access.map((a) => <div className="item row between" key={a.id}><div><b>{a.name}</b><small>{a.role}</small></div><button className="btn ghost sm" onClick={() => upd({ access: plan.access.filter((x) => x.id !== a.id) })}>Remove</button></div>)}
          <Note>Permissions are recorded in this simulation. In the live product relatives sign in securely to see the plan.</Note>
        </Card>
        <button className="btn ghost" onClick={() => { if (confirm("Delete this plan from this device?")) setPlan(null); }}>Delete plan</button>
      </div>
    </div>
  );
}

function Docs() {
  return (
    <div className="stack">
      {DOCS.map((d) => <Card key={d.t} title={d.t} right={<Badge tone="grey">{d.by}</Badge>}><p>{d.d}</p></Card>)}
      <Note>{DOC_NOTE}</Note>
    </div>
  );
}

function Memorial() {
  const [m, setM] = useStore("fun_memorial", null);
  const [msgs, setMsgs] = useStore("fun_memmsgs", []);
  const [f, setF] = useState({ name: "", dates: "", about: "" });
  const [t, setT] = useState("");
  return (
    <div className="g2">
      <Card title="Memorial (optional)" right={<Badge tone="green">Private by default</Badge>}>
        {!m ? (
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!f.name.trim()) return; setM({ ...f, id: uid("MEM"), visibility: "Family only", at: stamp() }); }}>
            <Field label="Name (as the family wishes)"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Dates (optional)"><input value={f.dates} onChange={(e) => setF({ ...f, dates: e.target.value })} /></Field>
            <Field label="A few words (optional)"><textarea rows="3" value={f.about} onChange={(e) => setF({ ...f, about: e.target.value })} /></Field>
            <button className="btn">Create a private memorial</button>
            <small className="muted">Memorials are never created automatically and are never public unless an authorised family member chooses so.</small>
          </form>
        ) : (
          <div className="stack">
            <h3>{m.name}</h3><small className="muted">{m.dates}</small><p>{m.about}</p>
            <Field label="Who can see this"><select value={m.visibility} onChange={(e) => setM({ ...m, visibility: e.target.value })}><option>Family only</option><option>Invited people</option></select></Field>
            <button className="btn ghost sm" onClick={() => { if (confirm("Remove this memorial and its messages from this device?")) { setM(null); setMsgs([]); } }}>Remove memorial</button>
          </div>
        )}
      </Card>
      <Card title="Messages of remembrance">
        {!m ? <Empty>Create a memorial first.</Empty> : (
          <>
            <form className="row" onSubmit={(e) => { e.preventDefault(); if (!t.trim()) return; setMsgs([{ id: uid("MSG"), at: stamp(), text: t.trim() }, ...msgs]); setT(""); }}>
              <input style={{ flex: 1 }} value={t} onChange={(e) => setT(e.target.value)} placeholder="Write a kind message" aria-label="Message" /><button className="btn sm">Add</button>
            </form>
            {msgs.map((x) => <div className="item" key={x.id}><small>{x.at}</small>{x.text}</div>)}
          </>
        )}
        <Note>Photographs and public pages need consent from authorised family members and an administrator's moderation, which this offline simulation does not include.</Note>
      </Card>
    </div>
  );
}

function Support() {
  return (
    <div className="g2">
      <Card title="Talk to someone"><p>Grief can be heavy. Free, confidential counselling: <a href="tel:14416" style={{ fontWeight: 800 }}>Tele-MANAS 14416</a> (24×7, many languages). If you feel unsafe, call <a href="tel:112" style={{ fontWeight: 800 }}>112</a>.</p></Card>
      <Card title="Local support"><Empty>Counsellors, support groups and family assistance organisations are listed here once verified. None are shown yet, so none are made up.</Empty></Card>
      <Card title="More help"><p>Financial assistance, pension and insurance information depends on your state and situation. Ask the local registrar, panchayat or social welfare office. <Link to="/documents" style={{ textDecoration: "underline" }}>Document assistance</Link> · <Link to="/helplines" style={{ textDecoration: "underline" }}>Emergency numbers</Link></p></Card>
    </div>
  );
}
