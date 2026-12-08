import { useState } from "react";
import { Page, Card, Badge, Field, Empty, Note } from "../components/ui.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import useOnline from "../hooks/useOnline.js";

const T = {
  en: { title: "Assisted registration", name: "Full name", age: "Age", village: "Village", operator: "Assisted by (operator name)",
    method: "Consent method", consent: "The person understands and agrees to be registered", save: "Save offline", sync: "Sync now", queue: "Sync queue", guardian: "Guardian name (required under 18)" },
  hi: { title: "सहायता से पंजीकरण", name: "पूरा नाम", age: "उम्र", village: "गाँव", operator: "सहायक (ऑपरेटर) का नाम",
    method: "सहमति का तरीका", consent: "व्यक्ति समझता है और पंजीकरण के लिए सहमत है", save: "ऑफ़लाइन सहेजें", sync: "अभी सिंक करें", queue: "सिंक कतार", guardian: "अभिभावक का नाम (18 से कम उम्र में ज़रूरी)" },
  mr: { title: "सहाय्यित नोंदणी", name: "पूर्ण नाव", age: "वय", village: "गाव", operator: "सहाय्यकाचे (ऑपरेटर) नाव",
    method: "संमतीची पद्धत", consent: "व्यक्तीला समजले आहे आणि नोंदणीला संमती आहे", save: "ऑफलाइन जतन करा", sync: "आता सिंक करा", queue: "सिंक रांग", guardian: "पालकाचे नाव (१८ वर्षांखालील असल्यास आवश्यक)" },
};
const VOICE = { en: "en-IN", hi: "hi-IN", mr: "mr-IN" };
const key = (r) => `${r.name.trim().toLowerCase()}|${r.village.trim().toLowerCase()}|${r.age}`;
const blank = { name: "", age: "", village: "", operator: "", method: "Verbal", guardian: "", consent: false };

export default function Rural() {
  const [lang, setLang] = useState("en");
  const [f, setF] = useState(blank);
  const [err, setErr] = useState("");
  const [recs, setRecs] = useStore("rural", []);
  const [simOffline, setSimOffline] = useState(false);
  const [msg, setMsg] = useState("");
  const [receipt, setReceipt] = useState(null);
  const realOnline = useOnline();
  const online = realOnline && !simOffline;
  const t = T[lang];
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  function speak() {
    if (!("speechSynthesis" in window)) { setMsg("Text-to-speech is not supported on this device. A human helper should read the form aloud."); return; }
    const u = new SpeechSynthesisUtterance([t.title, t.name, t.age, t.village, t.operator, t.consent].join(". "));
    u.lang = VOICE[lang];
    window.speechSynthesis.cancel(); window.speechSynthesis.speak(u);
    setMsg("If you hear nothing, this device may not have a voice for this language. Use human assistance.");
  }

  function save(e) {
    e.preventDefault();
    const age = Number(f.age);
    if (!f.name.trim() || !f.village.trim() || !f.operator.trim() || !f.age) return setErr("Name, age, village and operator name are required.");
    if (!(age >= 0 && age <= 120)) return setErr("Enter a valid age.");
    if (!f.consent) return setErr("Informed consent is required. An operator cannot consent for someone without lawful authority.");
    if (age < 18 && !f.guardian.trim()) return setErr("A guardian name is required for someone under 18.");
    setErr("");
    const rec = { ...f, age, ref: uid("RUR"), status: "Pending sync", createdAt: stamp() };
    setRecs([rec, ...recs]); setReceipt(rec); setF(blank);
  }

  function sync() {
    if (!online) { setMsg("No connection. Records stay safely in the local queue until you are online."); return; }
    const pending = recs.filter((r) => r.status === "Pending sync").length;
    if (!pending) { setMsg("Nothing pending."); return; }
    const known = recs.filter((r) => r.status === "Synced");
    let conflicts = 0;
    const res = recs.map((r) => {
      if (r.status !== "Pending sync") return r;
      const d = known.find((s) => key(s) === key(r));
      if (d) { conflicts++; return { ...r, status: "Conflict", conflictWith: d.ref }; }
      const n = { ...r, status: "Synced", syncedAt: stamp() }; known.push(n); return n;
    });
    setRecs(res);
    setMsg(`Sync finished (simulated server): ${pending - conflicts} synced, ${conflicts} need review. Nothing was overwritten.`);
  }

  const resolve = (ref, status) => setRecs(recs.map((r) => (r.ref === ref ? { ...r, status } : r)));
  const tone = { "Pending sync": "amber", Synced: "green", Conflict: "red", Discarded: "grey" };

  return (
    <Page eyebrow="RURAL & TRIBAL ACCESS" title="Register people, even with no internet"
      sub="Records are saved on this device first, then synced when a connection returns. This simulation never sends data anywhere.">
      <div className="row" style={{ marginBottom: 18 }}>
        <Badge tone={online ? "green" : "amber"}>{online ? "Online" : "Offline mode"}</Badge>
        <label className="check"><input type="checkbox" checked={simOffline} onChange={(e) => setSimOffline(e.target.checked)} />Simulate no connection</label>
        <select style={{ width: 150 }} value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Language">
          <option value="en">English</option><option value="hi">हिन्दी</option><option value="mr">मराठी</option>
        </select>
        <button className="btn ghost sm" onClick={speak}>🔊 Read aloud</button>
      </div>
      <div className="g2">
        <Card title={t.title}>
          <form className="stack" onSubmit={save}>
            <div className="formgrid">
              <Field label={t.name}><input value={f.name} onChange={set("name")} /></Field>
              <Field label={t.age}><input type="number" value={f.age} onChange={set("age")} /></Field>
              <Field label={t.village}><input value={f.village} onChange={set("village")} /></Field>
              <Field label={t.operator}><input value={f.operator} onChange={set("operator")} /></Field>
              <Field label={t.method}>
                <select value={f.method} onChange={set("method")}><option>Verbal</option><option>Thumbprint</option><option>Signature</option><option>Guardian with lawful authority</option></select>
              </Field>
              <Field label={t.guardian}><input value={f.guardian} onChange={set("guardian")} /></Field>
            </div>
            <label className="check"><input type="checkbox" checked={f.consent} onChange={set("consent")} />{t.consent}</label>
            {err && <p className="err">{err}</p>}
            <button className="btn">{t.save}</button>
            <Note>Hindi and Marathi labels are sample translations and must be validated by local speakers. Speech support varies by device. Always offer human help.</Note>
          </form>
          {receipt && (
            <div className="printable" style={{ marginTop: 16, border: "2px dashed var(--line)", borderRadius: 16, padding: 14 }}>
              <b>Paper acknowledgement (not a government document)</b>
              <p>Reference: <b>{receipt.ref}</b></p>
              <p>{receipt.name}, age {receipt.age}, {receipt.village}</p>
              <p>Assisted by {receipt.operator} · Consent: {receipt.method} · {receipt.createdAt}</p>
              <p>Status: {receipt.status}</p>
              <button className="btn ghost sm no-print" onClick={() => window.print()}>Print receipt</button>
            </div>
          )}
        </Card>
        <Card title={t.queue} right={<button className="btn sm" onClick={sync}>{t.sync}</button>}>
          {msg && <p className="okmsg" style={{ marginBottom: 10 }}>{msg}</p>}
          {recs.length === 0 && <Empty>No registrations yet.</Empty>}
          {recs.map((r) => (
            <div className="item" key={r.ref}>
              <div className="row between"><b>{r.name} · {r.village}</b><Badge tone={tone[r.status]}>{r.status}</Badge></div>
              <small>{r.ref} · age {r.age} · assisted by {r.operator} · {r.createdAt}</small>
              {r.status === "Conflict" && (
                <div className="row" style={{ marginTop: 8 }}>
                  <small>Possible duplicate of {r.conflictWith}.</small>
                  <button className="btn ghost sm" onClick={() => resolve(r.ref, "Synced")}>Different person, keep both</button>
                  <button className="btn ghost sm" onClick={() => resolve(r.ref, "Discarded")}>Discard this one</button>
                </div>
              )}
            </div>
          ))}
        </Card>
      </div>
    </Page>
  );
}
