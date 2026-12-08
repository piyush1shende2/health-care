import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note, Stepper } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { EDU, PREFS, CONSENT_TEXT, OFFICIAL, ORGS_NOTE, LAST_REVIEWED } from "../data/donation.js";

const TABS = ["Learn", "My preference", "Family", "My dashboard", "Organisations"];
const STEPS = ["Read", "Choose", "Review consent", "Confirm", "Acknowledgement"];
const EMPTY = { name: "", dob: "", phone: "", address: "", ecName: "", ecPhone: "", lang: "English", prefs: [], official: "" };

export default function Donation() {
  const [tab, setTab] = useState("Learn");
  const [donor, setDonor] = useStore("don_donor", null);
  const [audit, setAudit] = useStore("don_audit", []);
  const [family, setFamily] = useStore("don_family", []);
  const [read, setRead] = useStore("don_read", false);
  const log = (s) => setAudit((a) => [{ t: stamp(), s }, ...a]);

  return (
    <Page eyebrow="ORGAN & TISSUE DONATION CENTRE" title="A gift of life, given with care"
      sub="Learn, decide in your own time, and tell the people who matter. Donation is always voluntary, and this platform never decides eligibility.">
      <div className="chips tabs" role="tablist" style={{ marginTop: 0 }}>
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div style={{ marginTop: 18 }}>
        {tab === "Learn" && <Learn onRead={() => { if (!read) { setRead(true); log("Information viewed"); } }} />}
        {tab === "My preference" && <Pledge donor={donor} setDonor={setDonor} log={log} read={read} />}
        {tab === "Family" && <Family donor={donor} family={family} setFamily={setFamily} log={log} />}
        {tab === "My dashboard" && <Dash donor={donor} family={family} audit={audit} read={read} go={setTab} />}
        {tab === "Organisations" && <Orgs />}
      </div>
    </Page>
  );
}

function Learn({ onRead }) {
  const [open, setOpen] = useState("");
  return (
    <div className="stack">
      {EDU.map((x) => (
        <Card key={x.q}>
          <button className="accbtn" aria-expanded={open === x.q} onClick={() => { setOpen(open === x.q ? "" : x.q); onRead(); }}>
            <b>{x.q}</b><span aria-hidden="true">{open === x.q ? "−" : "+"}</span>
          </button>
          {open === x.q && <div className="stack" style={{ marginTop: 10 }}>{x.a.map((p) => <p key={p}>{p}</p>)}</div>}
        </Card>
      ))}
      <Note>{LAST_REVIEWED}. Do not rely on this page alone. Check current facts at {OFFICIAL[0].name} (<a href={OFFICIAL[0].url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{OFFICIAL[0].url.replace("https://", "")}</a>). There is no payment of any kind for donation, and no one may buy, sell or advertise organs.</Note>
    </div>
  );
}

function Pledge({ donor, setDonor, log, read }) {
  const [step, setStep] = useState(donor ? 4 : 0);
  const [f, setF] = useState(donor || EMPTY);
  const [agree, setAgree] = useState([]);
  const [err, setErr] = useState("");
  const [officialRef, setOfficialRef] = useState("");
  const age = f.dob ? Math.floor((Date.now() - new Date(f.dob)) / 31557600000) : null;

  function next() {
    setErr("");
    if (step === 1) {
      if (!f.name.trim()) return setErr("Enter your full name.");
      if (!f.prefs.length) return setErr("Choose at least one option.");
      if (!f.dob) return setErr("Enter your date of birth.");
    }
    if (step === 2 && agree.length < CONSENT_TEXT.length) return setErr("Please read and tick every statement to continue.");
    if (step === 3) {
      const rec = { ...f, id: uid("DON"), status: "Consent declaration completed", at: stamp(), consentAt: stamp(), history: [] };
      setDonor(rec); log(`Preference saved: ${f.prefs.join(", ")}`); log("Consent declaration completed");
    }
    setStep(step + 1);
  }
  function withdraw() {
    if (!confirm("Withdraw your expression of interest? Your history is kept.")) return;
    setDonor({ ...donor, status: "Preference withdrawn", prefs: [] }); log("Preference withdrawn");
    setStep(0); setF(EMPTY); setAgree([]);
  }
  function addRef(e) {
    e.preventDefault();
    if (!officialRef.trim()) return;
    setDonor({ ...donor, official: officialRef.trim(), status: "Official registration reference added" });
    log("Official registration reference added (entered by you, not verified by this platform)"); setOfficialRef("");
  }
  const toggle = (id) => setF({ ...f, prefs: f.prefs.includes(id) ? f.prefs.filter((x) => x !== id) : [...f.prefs, id] });

  return (
    <div className="g2">
      <div className="stack">
        <Stepper steps={STEPS} current={Math.min(step, 4)} />
        {step === 0 && (
          <Card title="Step 1: Read first">
            <p>Take your time. Reading the information first helps you decide. {read ? <Badge tone="green">Information viewed</Badge> : <Badge tone="amber">You have not opened the Learn tab yet</Badge>}</p>
            <button className="btn" style={{ marginTop: 12 }} onClick={() => setStep(1)}>Continue</button>
          </Card>
        )}
        {step === 1 && (
          <Card title="Step 2: Your details and choice">
            <div className="stack">
              <div className="formgrid">
                <Field label="Full name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
                <Field label="Date of birth"><input type="date" value={f.dob} onChange={(e) => setF({ ...f, dob: e.target.value })} /></Field>
                <Field label="Phone (optional)"><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
                <Field label="Preferred language"><select value={f.lang} onChange={(e) => setF({ ...f, lang: e.target.value })}>{["English", "Hindi", "Marathi", "Other"].map((l) => <option key={l}>{l}</option>)}</select></Field>
              </div>
              <Field label="Address (optional)"><input value={f.address} onChange={(e) => setF({ ...f, address: e.target.value })} /></Field>
              <div className="formgrid">
                <Field label="Emergency contact name (optional)"><input value={f.ecName} onChange={(e) => setF({ ...f, ecName: e.target.value })} /></Field>
                <Field label="Emergency contact phone"><input inputMode="tel" value={f.ecPhone} onChange={(e) => setF({ ...f, ecPhone: e.target.value })} /></Field>
              </div>
              <div><b>What I wish to express</b>
                <div className="stack" style={{ marginTop: 8 }}>{PREFS.map((p) => (
                  <label key={p.id} className="check"><input type="checkbox" checked={f.prefs.includes(p.id)} onChange={() => toggle(p.id)} /><span>{p.label}</span></label>))}</div></div>
              {age !== null && age < 18 && <p className="warnmsg">Under 18: a parent or guardian must be involved, and the law has specific rules for minors. Please read the official guidance first.</p>}
              {err && <p className="err">{err}</p>}
              <div className="row"><button className="btn ghost" onClick={() => setStep(0)}>Back</button><button className="btn" onClick={next}>Continue</button></div>
              <small className="muted">We ask only for what is needed. No medical history is collected.</small>
            </div>
          </Card>
        )}
        {step === 2 && (
          <Card title="Step 3: Review consent information">
            <div className="stack">
              {CONSENT_TEXT.map((t, i) => (
                <label key={i} className="check"><input type="checkbox" checked={agree.includes(i)} onChange={() => setAgree(agree.includes(i) ? agree.filter((x) => x !== i) : [...agree, i])} /><span>{t}</span></label>))}
              {err && <p className="err">{err}</p>}
              <div className="row"><button className="btn ghost" onClick={() => setStep(1)}>Back</button><button className="btn" onClick={next}>Continue</button></div>
            </div>
          </Card>
        )}
        {step === 3 && (
          <Card title="Step 4: Confirm your declaration">
            <p>I, <b>{f.name}</b>, voluntarily express my wish for: <b>{f.prefs.map((id) => PREFS.find((p) => p.id === id)?.label).join("; ")}</b>.</p>
            <div className="row" style={{ marginTop: 12 }}><button className="btn ghost" onClick={() => setStep(2)}>Back</button><button className="btn" onClick={next}>Confirm and save</button></div>
          </Card>
        )}
        {step >= 4 && donor && (
          <Card title="Platform acknowledgement" right={<Badge tone="amber">Not an official donor card</Badge>}>
            <div className="printable stack">
              <h3>Donation preference acknowledgement</h3>
              <p><b>Reference:</b> {donor.id} · <b>Date:</b> {donor.consentAt}</p>
              <p><b>Name:</b> {donor.name}</p>
              <p><b>Preference:</b> {donor.prefs.length ? donor.prefs.map((id) => PREFS.find((p) => p.id === id)?.label).join("; ") : "None (withdrawn)"}</p>
              <p><b>Status:</b> {donor.status}</p>
              {donor.official && <p><b>Official reference (entered by donor, not verified here):</b> {donor.official}</p>}
              <p className="simnote">This is a Healthcare Connect workflow record. It is not an official donor card or legal registration, and it does not decide medical eligibility. To register officially, follow the process on notto.mohfw.gov.in or your state authority.</p>
            </div>
            <div className="row" style={{ marginTop: 12 }}>
              <button className="btn" onClick={() => window.print()}>Print or save as PDF</button>
              <button className="btn ghost" onClick={() => { setF({ ...donor }); setAgree([]); setStep(1); }}>Update my preference</button>
              <button className="btn ghost" onClick={withdraw}>Withdraw</button>
            </div>
          </Card>
        )}
      </div>
      <div className="stack">
        <Card title="Official registration">
          <p className="hld">To make an official pledge, use the process published by NOTTO or your state authority. If you receive an official pledge or registration number, add it here.</p>
          {donor ? (
            <form className="row" onSubmit={addRef} style={{ marginTop: 10 }}>
              <input style={{ flex: 1 }} value={officialRef} onChange={(e) => setOfficialRef(e.target.value)} placeholder="Official reference number" aria-label="Official reference" />
              <button className="btn sm">Add</button>
            </form>
          ) : <Empty>Save your preference first.</Empty>}
          <p style={{ marginTop: 10 }}><a href={OFFICIAL[0].url} target="_blank" rel="noreferrer" className="btn ghost sm">Open NOTTO website</a></p>
        </Card>
        <Note>There is no buying, selling, advertising or negotiating of organs or tissues here, and no organ matching. Those decisions belong to authorised medical teams.</Note>
      </div>
    </div>
  );
}

function Family({ donor, family, setFamily, log }) {
  const [f, setF] = useState({ name: "", rel: "", phone: "" });
  if (!donor) return <Card><Empty>Save your preference first, then you can choose who to tell.</Empty></Card>;
  const add = (e) => {
    e.preventDefault();
    if (!f.name.trim()) return;
    setFamily([...family, { id: uid("FC"), ...f, informed: false, share: false }]);
    log(`Added family contact ${f.name.trim()}`); setF({ name: "", rel: "", phone: "" });
  };
  const upd = (id, patch, msg) => { setFamily(family.map((x) => (x.id === id ? { ...x, ...patch } : x))); log(msg); };
  return (
    <div className="g2">
      <Card title="Family and contacts">
        <form className="stack" onSubmit={add}>
          <div className="formgrid">
            <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <Field label="Relationship"><input value={f.rel} onChange={(e) => setF({ ...f, rel: e.target.value })} /></Field>
            <Field label="Phone"><input inputMode="tel" value={f.phone} onChange={(e) => setF({ ...f, phone: e.target.value })} /></Field>
          </div>
          <button className="btn">Add contact</button>
        </form>
        {family.length === 0 && <Empty>No contacts yet.</Empty>}
        {family.map((c) => (
          <div className="item" key={c.id}>
            <div className="row between"><div><b>{c.name}</b><small>{c.rel} · {c.phone}</small></div><button className="btn ghost sm" onClick={() => { setFamily(family.filter((x) => x.id !== c.id)); log(`Removed family contact ${c.name}`); }}>Remove</button></div>
            <label className="check"><input type="checkbox" checked={c.informed} onChange={() => upd(c.id, { informed: !c.informed }, `${c.informed ? "Unmarked" : "Marked"} ${c.name} as informed`)} /><span>I have told them about my wish</span></label>
            <label className="check"><input type="checkbox" checked={c.share} onChange={() => upd(c.id, { share: !c.share }, `${c.share ? "Stopped sharing" : "Allowed sharing"} my preference summary with ${c.name}`)} /><span>Allow them to see my preference summary (off by default)</span></label>
          </div>
        ))}
      </Card>
      <div className="stack">
        <Card title="Why tell your family?">
          <p>Hospital teams follow the law, which includes speaking with family or authorised persons. Families who already know your wish can act on it with confidence and less distress.</p>
          <Note>Nothing is disclosed to anyone automatically. Only people you tick above may see your preference summary, and you can switch that off any time. Sharing here is a simulation: nothing is sent.</Note>
        </Card>
        <Card title="Download my summary"><button className="btn ghost" onClick={() => window.print()}>Print my preference summary</button></Card>
      </div>
    </div>
  );
}

function Dash({ donor, family, audit, read, go }) {
  const chips = [["Information viewed", read], ["Preference saved", !!donor && donor.status !== "Preference withdrawn"], ["Consent declaration completed", !!donor?.consentAt && donor.status !== "Preference withdrawn"],
    ["Official registration pending", !!donor && !donor.official && donor.status !== "Preference withdrawn"], ["Official registration reference added", !!donor?.official], ["Preference withdrawn", donor?.status === "Preference withdrawn"]];
  return (
    <div className="g2">
      <div className="stack">
        <Card title="My status" right={<Badge tone="grey">Platform workflow status</Badge>}>
          <div className="chips" style={{ marginTop: 0 }}>{chips.map(([l, on]) => <span key={l} className={`chip ${on ? "on" : ""}`}>{on ? "✓ " : ""}{l}</span>)}</div>
          <Note>These statuses show your progress in this app only. They are not medical eligibility or donation availability.</Note>
          {donor && <p style={{ marginTop: 10 }}><b>Preference:</b> {donor.prefs.length ? donor.prefs.map((id) => PREFS.find((p) => p.id === id)?.label).join("; ") : "Withdrawn"}<br />
            <b>Official reference:</b> {donor.official || "None added"}<br /><b>Family informed:</b> {family.filter((c) => c.informed).length} of {family.length}</p>}
          {!donor && <button className="btn" onClick={() => go("My preference")}>Record my preference</button>}
        </Card>
        <Card title="Support">
          <p>Questions about donation: NOTTO <a href={OFFICIAL[0].url} target="_blank" rel="noreferrer" style={{ textDecoration: "underline" }}>{OFFICIAL[0].url.replace("https://", "")}</a>. Feeling worried or distressed: <a href="tel:14416" style={{ fontWeight: 800 }}>Tele-MANAS 14416</a>.</p>
        </Card>
      </div>
      <Card title="Consent and change history">
        {audit.length === 0 && <Empty>Nothing recorded yet.</Empty>}
        {audit.map((a, i) => <div className="item" key={i}><small>{a.t}</small>{a.s}</div>)}
      </Card>
    </div>
  );
}

function Orgs() {
  return (
    <div className="stack">
      <Card title={OFFICIAL[0].name} right={<Badge tone="green">Official national body</Badge>}>
        <p className="hld">{OFFICIAL[0].note}</p>
        <a href={OFFICIAL[0].url} target="_blank" rel="noreferrer" className="btn ghost sm">Visit website</a>
      </Card>
      <Card title="Authorised hospitals, tissue banks and eye banks"><Empty>No entries yet.</Empty><Note>{ORGS_NOTE}</Note></Card>
    </div>
  );
}
