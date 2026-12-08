import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Card, Badge, Field, Empty, Note, Bars, Donut } from "../components/ui.jsx";
import Reel from "../components/Reel.jsx";
import VideoBg from "../components/VideoBg.jsx";
import useStore, { uid, stamp } from "../hooks/useStore.js";
import { VIDEOS, FITNESS_REEL } from "../data/videos.js";
import { EXERCISES, CATS, LEVELS, EQUIP, TEMPLATES, DAYS, GOALS, SAMPLE_CHALLENGES, PROFESSIONALS, DEVICES } from "../data/fitness.js";

const TABS = ["Today", "Exercises", "Planner", "Health log", "Wellbeing", "Challenges", "Experts", "Devices", "Profile"];
const dkey = (d = new Date()) => d.toLocaleDateString("en-CA");
const exById = (id) => EXERCISES.find((x) => x.id === id);
const num = (v) => (v === "" || v == null ? null : Number(v));

export default function Fitness() {
  const [tab, setTab] = useState("Today");
  const [profile, setProfile] = useStore("fit_profile", { age: "", height: "", weight: "", level: "Beginner", goals: [], equipment: [], access: "", lang: "English", restrictions: "" });
  return (
    <Page eyebrow="FITNESS & WELLBEING CENTRE" title="Move more, feel better, at your own pace"
      sub="Walking, yoga, home workouts, breathing and more for every age and ability. You choose the plan. Nothing here is medical advice.">
      <div className="chips tabs" role="tablist" style={{ marginTop: 0 }}>
        {TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
      </div>
      <div style={{ marginTop: 18 }}>
        {tab === "Today" && <Today profile={profile} go={setTab} />}
        {tab === "Exercises" && <Library />}
        {tab === "Planner" && <Planner />}
        {tab === "Health log" && <HealthLog profile={profile} />}
        {tab === "Wellbeing" && <Wellbeing />}
        {tab === "Challenges" && <Challenges />}
        {tab === "Experts" && <Experts />}
        {tab === "Devices" && <Devices />}
        {tab === "Profile" && <Profile profile={profile} setProfile={setProfile} />}
      </div>
      <div className="sec"><h2>Learn how your body moves</h2><Reel slugs={FITNESS_REEL} /></div>
    </Page>
  );
}

/* ---------------- Today ---------------- */
function Today({ profile, go }) {
  const [acts, setActs] = useStore("fit_acts", []);
  const [water, setWater] = useStore("fit_water", []);
  const [sleep, setSleep] = useStore("fit_sleep", []);
  const [goals, setGoals] = useStore("fit_goals", { steps: 6000, active: 30, water: 2000 });
  const [f, setF] = useState({ ex: "walk", min: "", km: "", steps: "" });
  const [sl, setSl] = useState("");
  const [err, setErr] = useState("");
  const today = dkey();
  const w = num(profile.weight);

  function addAct(e) {
    e.preventDefault();
    const min = num(f.min);
    if (!min || min <= 0 || min > 600) return setErr("Enter the minutes you were active (1 to 600).");
    setErr("");
    const ex = exById(f.ex);
    const cal = w ? Math.round(ex.met * w * (min / 60)) : null;
    setActs([{ id: uid("ACT"), date: today, ex: f.ex, min, km: num(f.km) || 0, steps: num(f.steps) || 0, cal, source: "User-entered" }, ...acts]);
    setF({ ex: f.ex, min: "", km: "", steps: "" });
  }
  const day = acts.filter((a) => a.date === today);
  const sum = (k, list = day) => list.reduce((s, a) => s + (a[k] || 0), 0);
  const kmOf = (ids) => day.filter((a) => ids.includes(a.ex)).reduce((s, a) => s + a.km, 0);
  const cal = day.some((a) => a.cal != null) ? sum("cal") : null;
  const waterToday = water.filter((x) => x.date === today).reduce((s, x) => s + x.ml, 0);
  const sleepToday = sleep.find((x) => x.date === today);

  const week = useMemo(() => Array.from({ length: 7 }).map((_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (6 - i));
    const k = dkey(d);
    return { label: d.toLocaleDateString("en-IN", { weekday: "short" }), value: acts.filter((a) => a.date === k).reduce((s, a) => s + a.min, 0) };
  }), [acts]);
  const month = dkey().slice(0, 7);
  const mActs = acts.filter((a) => a.date.startsWith(month));
  const mDays = new Set(mActs.map((a) => a.date)).size;

  const pct = (v, g) => Math.min(100, g ? (v / g) * 100 : 0);
  return (
    <div className="g2">
      <div className="stack">
        <Card title="Today so far" right={<Badge tone="blue">{today}</Badge>}>
          <div className="stats">
            <div className="stat"><b>{sum("steps")}</b><small>Steps (entered)</small></div>
            <div className="stat"><b>{kmOf(["walk", "lowwalk", "stairs"]).toFixed(1)}</b><small>Walking km</small></div>
            <div className="stat"><b>{kmOf(["run"]).toFixed(1)}</b><small>Running km</small></div>
            <div className="stat"><b>{sum("min")}</b><small>Active minutes</small></div>
            <div className="stat"><b>{cal ?? "–"}</b><small>kcal burned (estimate)</small></div>
            <div className="stat"><b>{waterToday}</b><small>Water (ml)</small></div>
            <div className="stat"><b>{sleepToday ? `${sleepToday.h}h` : "–"}</b><small>Sleep (entered)</small></div>
          </div>
          <Note>Every figure on this page comes from what you enter yourself. Calories are rough estimates (activity intensity × your weight × time), not measured. {!w && "Add your weight in Profile to see calorie estimates."}</Note>
        </Card>
        <Card title="Log an activity">
          <form className="stack" onSubmit={addAct}>
            <div className="formgrid">
              <Field label="Activity"><select value={f.ex} onChange={(e) => setF({ ...f, ex: e.target.value })}>{EXERCISES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
              <Field label="Minutes"><input inputMode="numeric" value={f.min} onChange={(e) => setF({ ...f, min: e.target.value })} /></Field>
              <Field label="Distance (km, optional)"><input inputMode="decimal" value={f.km} onChange={(e) => setF({ ...f, km: e.target.value })} /></Field>
              <Field label="Steps (optional)"><input inputMode="numeric" value={f.steps} onChange={(e) => setF({ ...f, steps: e.target.value })} /></Field>
            </div>
            {err && <p className="err">{err}</p>}
            <button className="btn">Save activity</button>
          </form>
        </Card>
        <Card title="Water and sleep">
          <div className="row">
            {[150, 250, 500].map((ml) => <button key={ml} className="btn ghost sm" onClick={() => setWater([{ id: uid("W"), date: today, ml }, ...water])}>+{ml} ml</button>)}
            {waterToday > 0 && <button className="btn ghost sm" onClick={() => setWater(water.filter((x, i) => !(i === water.findIndex((y) => y.date === today))))}>Undo last</button>}
          </div>
          <form className="row" style={{ marginTop: 12 }} onSubmit={(e) => { e.preventDefault(); const h = num(sl); if (!h || h <= 0 || h > 24) return; setSleep([{ id: uid("S"), date: today, h, source: "User-entered" }, ...sleep.filter((x) => x.date !== today)]); setSl(""); }}>
            <input style={{ maxWidth: 160 }} inputMode="decimal" placeholder="Hours slept last night" value={sl} onChange={(e) => setSl(e.target.value)} aria-label="Hours slept" />
            <button className="btn sm">Save sleep</button>
          </form>
        </Card>
      </div>
      <div className="stack">
        <Card title="Your goals" right={<Badge tone="grey">You decide</Badge>}>
          <div className="row" style={{ gap: 22 }}>
            <Donut value={pct(sum("steps"), goals.steps)} label="steps" size={96} />
            <Donut value={pct(sum("min"), goals.active)} label="active" size={96} />
            <Donut value={pct(waterToday, goals.water)} label="water" size={96} />
          </div>
          <div className="formgrid" style={{ marginTop: 14 }}>
            <Field label="Daily steps"><input inputMode="numeric" value={goals.steps} onChange={(e) => setGoals({ ...goals, steps: Number(e.target.value) || 0 })} /></Field>
            <Field label="Active minutes"><input inputMode="numeric" value={goals.active} onChange={(e) => setGoals({ ...goals, active: Number(e.target.value) || 0 })} /></Field>
            <Field label="Water (ml)"><input inputMode="numeric" value={goals.water} onChange={(e) => setGoals({ ...goals, water: Number(e.target.value) || 0 })} /></Field>
          </div>
          <Note>These are starting numbers, not medical targets. Set what suits you and your doctor's advice.</Note>
        </Card>
        <Card title="This week: active minutes"><Bars data={week} /></Card>
        <Card title="This month">
          <p><b>{mDays}</b> active days · <b>{mActs.reduce((s, a) => s + a.min, 0)}</b> minutes · <b>{mActs.length}</b> sessions</p>
          <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => go("Planner")}>Plan my week</button>
        </Card>
        <Card title="Exercise history">
          {acts.length === 0 && <Empty>No activity yet. Log your first walk.</Empty>}
          {acts.slice(0, 8).map((a) => (
            <div className="item row between" key={a.id}>
              <div><b>{exById(a.ex)?.name}</b><small>{a.date} · {a.min} min{a.km ? ` · ${a.km} km` : ""}{a.cal != null ? ` · ~${a.cal} kcal (est.)` : ""} · {a.source}</small></div>
              <button className="btn ghost sm" onClick={() => setActs(acts.filter((x) => x.id !== a.id))} aria-label="Delete activity">Delete</button>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Exercise library ---------------- */
function Library() {
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("All");
  const [lvl, setLvl] = useState("All");
  const [eq, setEq] = useState("All");
  const [open, setOpen] = useState("");
  const list = EXERCISES.filter((x) => (cat === "All" || x.cat === cat) && (lvl === "All" || x.level === lvl) && (eq === "All" || x.equip === eq) &&
    (!q.trim() || `${x.name} ${x.desc} ${x.groups}`.toLowerCase().includes(q.trim().toLowerCase())));
  return (
    <>
      <div className="card">
        <div className="formgrid">
          <Field label="Search"><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="yoga, chair, back pain…" /></Field>
          <Field label="Category"><select value={cat} onChange={(e) => setCat(e.target.value)}><option>All</option>{CATS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Level"><select value={lvl} onChange={(e) => setLvl(e.target.value)}><option>All</option>{LEVELS.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Equipment"><select value={eq} onChange={(e) => setEq(e.target.value)}><option>All</option>{EQUIP.map((c) => <option key={c}>{c}</option>)}</select></Field>
        </div>
      </div>
      <div className="g3" style={{ marginTop: 16 }}>
        {list.map((x) => (
          <section key={x.id} className="card exc">
            {x.clip && <div className="exvid"><VideoBg clip={VIDEOS[x.clip]} /></div>}
            <div className="row between" style={{ marginTop: x.clip ? 12 : 0 }}><Badge tone="blue">{x.cat}</Badge><Badge tone="grey">{x.level}</Badge></div>
            <h3 style={{ marginTop: 8 }}>{x.name}</h3>
            <p className="hld">{x.desc}</p>
            <small className="muted">{x.min} min · Equipment: {x.equip}</small>
            <button className="btn ghost sm" style={{ marginTop: 10 }} onClick={() => setOpen(open === x.id ? "" : x.id)} aria-expanded={open === x.id}>{open === x.id ? "Hide details" : "How to do it"}</button>
            {open === x.id && (
              <div className="stack" style={{ marginTop: 12 }}>
                <ol style={{ paddingLeft: 18 }}>{x.steps.map((s) => <li key={s}>{s}</li>)}</ol>
                <p><b>Safety:</b> {x.safety}</p>
                <p><b>Suitable for:</b> {x.groups}</p>
                <p><b>Easier version:</b> {x.alt}</p>
              </div>
            )}
          </section>
        ))}
        {list.length === 0 && <Empty>No exercise matches those filters.</Empty>}
      </div>
      <Note>Videos on this page are illustrative body-movement visuals. Add licensed or original demonstration videos per exercise in data/fitness.js (clip field).</Note>
    </>
  );
}

/* ---------------- Planner ---------------- */
function Planner() {
  const [plans, setPlans] = useStore("fit_plans", []);
  const [sessions, setSessions] = useStore("fit_sessions", []);
  const [name, setName] = useState("");
  const [add, setAdd] = useState({ plan: "", day: "Mon", ex: "walk" });
  const wk = dkey().slice(0, 7);
  function fromTemplate(t) {
    setPlans([{ id: uid("PLAN"), name: t.name, level: t.level, items: t.items.map(([day, ex]) => ({ id: uid("I"), day, ex })) }, ...plans]);
  }
  function create(e) {
    e.preventDefault();
    if (!name.trim()) return;
    setPlans([{ id: uid("PLAN"), name: name.trim(), level: "Custom", items: [] }, ...plans]);
    setName("");
  }
  const update = (id, fn) => setPlans(plans.map((p) => (p.id === id ? fn(p) : p)));
  const done = (planId, itemId) => sessions.some((s) => s.itemId === itemId && s.date === dkey());
  function complete(planId, item) {
    if (done(planId, item.id)) return setSessions(sessions.filter((s) => !(s.itemId === item.id && s.date === dkey())));
    setSessions([{ id: uid("SES"), planId, itemId: item.id, ex: item.ex, date: dkey(), at: stamp() }, ...sessions]);
  }
  return (
    <div className="g2">
      <div className="stack">
        <Card title="Start from a template" right={<Badge tone="grey">Optional</Badge>}>
          <div className="stack">
            {TEMPLATES.map((t) => (
              <div className="item row between" key={t.name}><div><b>{t.name}</b><small>{t.level} · {t.items.length} sessions a week</small></div>
                <button className="btn ghost sm" onClick={() => fromTemplate(t)}>Use template</button></div>
            ))}
          </div>
          <Note>Templates are examples. You can edit or delete every exercise, and you never have to follow a plan.</Note>
        </Card>
        <Card title="Create your own plan">
          <form className="row" onSubmit={create}><input style={{ flex: 1 }} value={name} onChange={(e) => setName(e.target.value)} placeholder="Plan name, e.g. Morning routine" aria-label="Plan name" /><button className="btn sm">Create</button></form>
        </Card>
        <Card title="Workout history">
          {sessions.length === 0 && <Empty>No completed sessions yet.</Empty>}
          {sessions.slice(0, 10).map((s) => <div className="item" key={s.id}><b>{exById(s.ex)?.name}</b><small>Completed {s.at}</small></div>)}
          {sessions.length > 0 && <small className="muted">{sessions.filter((s) => s.date.startsWith(wk)).length} sessions this month</small>}
        </Card>
      </div>
      <div className="stack">
        {plans.length === 0 && <Card title="My plans"><Empty>No plans yet. Pick a template or create your own.</Empty></Card>}
        {plans.map((p) => (
          <Card key={p.id} title={p.name} right={<button className="btn ghost sm" onClick={() => setPlans(plans.filter((x) => x.id !== p.id))}>Delete plan</button>}>
            {DAYS.map((d) => {
              const items = p.items.filter((i) => i.day === d);
              return (
                <div key={d} className="item">
                  <b>{d}</b>
                  {items.length === 0 && <small>Rest day</small>}
                  {items.map((i) => (
                    <div className="row between" key={i.id} style={{ marginTop: 6 }}>
                      <label className="check"><input type="checkbox" checked={done(p.id, i.id)} onChange={() => complete(p.id, i)} />
                        <span>{exById(i.ex)?.name} · {exById(i.ex)?.min} min</span></label>
                      <button className="btn ghost sm" onClick={() => update(p.id, (pl) => ({ ...pl, items: pl.items.filter((x) => x.id !== i.id) }))} aria-label={`Remove ${exById(i.ex)?.name}`}>Remove</button>
                    </div>
                  ))}
                </div>
              );
            })}
            <div className="row" style={{ marginTop: 12 }}>
              <select style={{ width: 90 }} value={add.plan === p.id ? add.day : "Mon"} onChange={(e) => setAdd({ ...add, plan: p.id, day: e.target.value })} aria-label="Day">{DAYS.map((d) => <option key={d}>{d}</option>)}</select>
              <select style={{ flex: 1, minWidth: 140 }} value={add.plan === p.id ? add.ex : "walk"} onChange={(e) => setAdd({ ...add, plan: p.id, ex: e.target.value })} aria-label="Exercise">{EXERCISES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>
              <button className="btn sm" onClick={() => { const a = add.plan === p.id ? add : { day: "Mon", ex: "walk" }; update(p.id, (pl) => ({ ...pl, items: [...pl.items, { id: uid("I"), day: a.day, ex: a.ex }] })); }}>Add</button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Health log ---------------- */
const TYPES = {
  bp: { label: "Blood pressure (mmHg)", two: true },
  hr: { label: "Resting heart rate (bpm)" },
  glu: { label: "Blood glucose (mg/dL)" },
  wt: { label: "Weight (kg)" },
};
function caution(type, a, b) {
  if (type === "bp" && (a >= 180 || b >= 120)) return { tone: "red", msg: "This is very high. If you have chest pain, severe headache, weakness, trouble speaking or breathlessness call 112 now. Otherwise seek urgent medical assessment." };
  if (type === "bp" && (a >= 140 || b >= 90 || a < 90 || b < 60)) return { tone: "amber", msg: "Outside the range doctors usually look for. One reading does not diagnose anything. Please get it checked by a qualified clinician." };
  if (type === "hr" && (a > 120 || a < 40)) return { tone: "amber", msg: "Unusual for a resting reading. Re-check after resting 5 minutes, and seek medical assessment if it persists or you feel unwell. Call 112 for fainting or chest pain." };
  if (type === "glu" && (a < 70 || a > 250)) return { tone: "amber", msg: "This reading is outside usual ranges. Seek qualified medical advice promptly. Call 112 if you feel confused, faint or very unwell." };
  return null;
}
function HealthLog({ profile }) {
  const [rows, setRows] = useStore("fit_meas", []);
  const [share, setShare] = useStore("fit_share", { doctor: "", cats: [] });
  const [audit, setAudit] = useStore("fit_audit", []);
  const [f, setF] = useState({ type: "bp", a: "", b: "" });
  const [msg, setMsg] = useState(null);
  const h = num(profile.height), w = num(profile.weight);
  const bmi = h && w ? w / Math.pow(h / 100, 2) : null;

  function save(e) {
    e.preventDefault();
    const a = num(f.a), b = num(f.b);
    if (!a || a <= 0 || (TYPES[f.type].two && (!b || b <= 0))) return setMsg({ tone: "red", msg: "Enter valid numbers." });
    setRows([{ id: uid("M"), type: f.type, a, b, at: stamp(), source: "User-entered" }, ...rows]);
    setMsg(caution(f.type, a, b) || { tone: "green", msg: "Saved. This app does not diagnose. Share trends with your clinician." });
    setF({ ...f, a: "", b: "" });
  }
  const toggle = (c) => {
    const on = share.cats.includes(c);
    setShare({ ...share, cats: on ? share.cats.filter((x) => x !== c) : [...share.cats, c] });
    setAudit([{ t: stamp(), s: `${on ? "Stopped sharing" : "Allowed sharing"} ${c}${share.doctor ? ` with ${share.doctor}` : ""}` }, ...audit]);
  };
  return (
    <div className="g2">
      <div className="stack">
        <Card title="Add a measurement" right={<Badge tone="blue">Optional</Badge>}>
          <form className="stack" onSubmit={save}>
            <Field label="Type"><select value={f.type} onChange={(e) => { setF({ type: e.target.value, a: "", b: "" }); setMsg(null); }}>{Object.entries(TYPES).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}</select></Field>
            <div className="formgrid">
              <Field label={TYPES[f.type].two ? "Systolic (top)" : "Value"}><input inputMode="decimal" value={f.a} onChange={(e) => setF({ ...f, a: e.target.value })} /></Field>
              {TYPES[f.type].two && <Field label="Diastolic (bottom)"><input inputMode="decimal" value={f.b} onChange={(e) => setF({ ...f, b: e.target.value })} /></Field>}
            </div>
            <button className="btn">Save</button>
            {msg && <p className={msg.tone === "red" ? "err" : msg.tone === "green" ? "okmsg" : "warnmsg"}>{msg.msg}</p>}
          </form>
          <Note>Emergency symptoms (chest pain, trouble breathing, fainting, stroke signs) need an emergency call. <a href="tel:112" style={{ fontWeight: 800, textDecoration: "underline" }}>Call 112</a> · <Link to="/helplines" style={{ textDecoration: "underline" }}>all emergency numbers</Link></Note>
        </Card>
        <Card title="BMI (screening only)">
          {bmi ? <p><b style={{ fontSize: 28 }}>{bmi.toFixed(1)}</b> <small className="muted">calculated from your profile height and weight</small></p> : <Empty>Add height and weight in Profile.</Empty>}
          <Note>BMI is a screening number, not a full picture of health. It ignores muscle, age, body shape and many other factors. Ask a clinician how to interpret it for you.</Note>
        </Card>
      </div>
      <div className="stack">
        <Card title="History">
          {rows.length === 0 && <Empty>No measurements yet.</Empty>}
          {rows.slice(0, 12).map((r) => (
            <div className="item row between" key={r.id}>
              <div><b>{TYPES[r.type].label.replace(/ \(.*\)/, "")}: {r.a}{r.b ? `/${r.b}` : ""}</b><small>{r.at} · Source: {r.source}</small></div>
              <button className="btn ghost sm" onClick={() => setRows(rows.filter((x) => x.id !== r.id))} aria-label="Delete measurement">Delete</button>
            </div>
          ))}
          <small className="muted">Sources are labelled: user-entered, wearable, clinician-recorded or calculated. Only user-entered and calculated values exist in this simulation.</small>
        </Card>
        <Card title="Share with my doctor (simulation)" right={<Badge tone="amber">SIMULATION</Badge>}>
          <Field label="Doctor's name"><input value={share.doctor} onChange={(e) => setShare({ ...share, doctor: e.target.value })} /></Field>
          <div className="stack" style={{ marginTop: 10 }}>
            {["Activity summary", "Sleep", "Measurements"].map((c) => (
              <label key={c} className="check"><input type="checkbox" checked={share.cats.includes(c)} onChange={() => toggle(c)} /><span>{c}</span></label>
            ))}
          </div>
          <Note>Fitness data stays separate from medical records. Nothing is sent in this simulation. Sharing is off until you switch it on, and every change is logged.</Note>
          {audit.slice(0, 4).map((a, i) => <small key={i} className="muted" style={{ display: "block" }}>• {a.t}: {a.s}</small>)}
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Wellbeing ---------------- */
function Wellbeing() {
  const [checks, setChecks] = useStore("fit_checks", []);
  const [notes, setNotes] = useStore("fit_journal", []);
  const [mood, setMood] = useState(3);
  const [stress, setStress] = useState(3);
  const [text, setText] = useState("");
  const [phase, setPhase] = useState(null);
  const [tick, setTick] = useState(0);
  useStoreTick(phase, setTick, setPhase);
  const labels = ["Very low", "Low", "Okay", "Good", "Very good"];
  return (
    <div className="g2">
      <div className="stack">
        <Card title="Daily check-in">
          <div className="stack">
            <Field label={`Mood: ${labels[mood - 1]}`}><input type="range" min="1" max="5" value={mood} onChange={(e) => setMood(Number(e.target.value))} /></Field>
            <Field label={`Stress: ${labels[stress - 1].replace("Very good", "Very high")}`}><input type="range" min="1" max="5" value={stress} onChange={(e) => setStress(Number(e.target.value))} /></Field>
            <button className="btn" onClick={() => setChecks([{ id: uid("CK"), at: stamp(), mood, stress }, ...checks])}>Save check-in</button>
            {checks.slice(0, 3).map((c) => <small key={c.id} className="muted">• {c.at}: mood {c.mood}/5, stress {c.stress}/5</small>)}
          </div>
          {(mood <= 1 || stress >= 5) && <p className="warnmsg" style={{ marginTop: 10 }}>You are carrying a lot. Talking to someone can help: <a href="tel:14416" style={{ fontWeight: 800 }}>Tele-MANAS 14416</a> (free, 24×7). If you may harm yourself, call <a href="tel:112" style={{ fontWeight: 800 }}>112</a> now.</p>}
        </Card>
        <Card title="Journal">
          <form className="stack" onSubmit={(e) => { e.preventDefault(); if (!text.trim()) return; setNotes([{ id: uid("J"), at: stamp(), text: text.trim() }, ...notes]); setText(""); }}>
            <textarea rows="3" value={text} onChange={(e) => setText(e.target.value)} placeholder="Write anything. It stays on this device." aria-label="Journal entry" />
            <button className="btn ghost">Save entry</button>
          </form>
          {notes.slice(0, 4).map((n) => <div className="item" key={n.id}><small>{n.at}</small>{n.text}</div>)}
        </Card>
      </div>
      <div className="stack">
        <Card title="Guided breathing (4 in · 6 out)">
          <div className="breath" aria-live="polite">
            <div className={`bubble ${phase === "in" ? "in" : phase === "out" ? "out" : ""}`}>{phase === "in" ? "Breathe in" : phase === "out" ? "Breathe out" : "Ready"}</div>
          </div>
          <div className="row" style={{ justifyContent: "center", marginTop: 10 }}>
            {phase ? <button className="btn ghost" onClick={() => setPhase(null)}>Stop</button> : <button className="btn" onClick={() => { setTick(0); setPhase("in"); }}>Start</button>}
          </div>
          <small className="muted" style={{ display: "block", textAlign: "center", marginTop: 8 }}>{phase ? `${tick} breaths done` : "Stop any time. Return to normal breathing if you feel light-headed."}</small>
        </Card>
        <div className="pagehero" style={{ minHeight: 190, margin: 0 }}><VideoBg clip={VIDEOS.wellbeing} /><div className="pagehero-shade" /><div className="pagehead" style={{ padding: 22 }}><h3 style={{ color: "#fff" }}>Calm mind, calm body</h3><p className="sub" style={{ color: "rgba(255,255,255,.85)", fontSize: 13 }}>Sleep, stress and gentle movement all support each other.</p></div></div>
        <Card title="Healthy habits">
          <ul style={{ paddingLeft: 18 }} className="stack">
            <li>Sleep and wake at similar times. Keep screens away from the last hour before bed.</li>
            <li>Eat a variety of whole foods, and drink water through the day.</li>
            <li>Move a little every hour if you sit for work. Try the desk posture reset.</li>
            <li>Keep in touch with people you trust.</li>
          </ul>
          <Note>Wellbeing tools do not replace professional mental healthcare. Tele-MANAS: <a href="tel:14416" style={{ fontWeight: 800 }}>14416</a> · Emergency: <a href="tel:112" style={{ fontWeight: 800 }}>112</a> · <Link to="/helplines" style={{ textDecoration: "underline" }}>more numbers</Link></Note>
        </Card>
      </div>
    </div>
  );
}
// Alternates in/out every few seconds while a breathing session is running.
function useStoreTick(phase, setTick, setPhase) {
  useEffect(() => {
    if (!phase) return;
    const t = setTimeout(() => {
      if (phase === "in") setPhase("out");
      else { setTick((n) => n + 1); setPhase("in"); }
    }, phase === "in" ? 4000 : 6000);
    return () => clearTimeout(t);
  }, [phase, setPhase, setTick]);
}

/* ---------------- Challenges ---------------- */
function Challenges() {
  const [mine, setMine] = useStore("fit_chal", []);
  const [custom, setCustom] = useStore("fit_chal_custom", []);
  const [f, setF] = useState({ name: "", target: "", unit: "minutes" });
  const all = [...custom, ...SAMPLE_CHALLENGES];
  const joined = (id) => mine.find((m) => m.id === id);
  const set = (id, fn) => setMine(mine.map((m) => (m.id === id ? fn(m) : m)));
  return (
    <div className="g2">
      <div className="stack">
        {all.map((c) => {
          const j = joined(c.id);
          return (
            <Card key={c.id} title={c.name} right={c.id.startsWith("CH-") ? <Badge tone="grey">Sample</Badge> : <Badge tone="blue">Yours</Badge>}>
              <p className="hld">{c.desc || `Reach ${c.target} ${c.unit}.`}</p>
              {!j ? <button className="btn sm" onClick={() => setMine([...mine, { id: c.id, progress: 0, share: false }])}>Join challenge</button> : (
                <div className="stack">
                  <div className="row"><b>{j.progress}</b> / {c.target} {c.unit}
                    <button className="btn ghost sm" onClick={() => set(c.id, (m) => ({ ...m, progress: m.progress + 1 }))}>+1</button>
                    <button className="btn ghost sm" onClick={() => set(c.id, (m) => ({ ...m, progress: Math.max(0, m.progress - 1) }))}>-1</button>
                    <button className="btn ghost sm" onClick={() => setMine(mine.filter((m) => m.id !== c.id))}>Leave</button></div>
                  <div className="meter"><i style={{ width: `${Math.min(100, (j.progress / c.target) * 100)}%` }} /></div>
                  {j.progress >= c.target && <p className="okmsg">🏅 Challenge complete. Well done!</p>}
                </div>
              )}
            </Card>
          );
        })}
      </div>
      <div className="stack">
        <Card title="Create a challenge">
          <form className="stack" onSubmit={(e) => { e.preventDefault(); const t = Number(f.target); if (!f.name.trim() || !t) return; setCustom([{ id: uid("CH"), name: f.name.trim(), target: t, unit: f.unit }, ...custom]); setF({ name: "", target: "", unit: "minutes" }); }}>
            <Field label="Name"><input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} /></Field>
            <div className="formgrid">
              <Field label="Target"><input inputMode="numeric" value={f.target} onChange={(e) => setF({ ...f, target: e.target.value })} /></Field>
              <Field label="Unit"><select value={f.unit} onChange={(e) => setF({ ...f, unit: e.target.value })}>{["minutes", "sessions", "days", "km"].map((u) => <option key={u}>{u}</option>)}</select></Field>
            </div>
            <button className="btn">Create</button>
          </form>
        </Card>
        <Card title="Friends and leaderboards">
          <Note>Inviting friends and shared leaderboards need an online service with accounts and privacy controls, which this offline simulation does not have. We do not show made-up rankings. Your own progress and badges are saved on this device.</Note>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Experts ---------------- */
function Experts() {
  const [reqs, setReqs] = useStore("fit_reqs", []);
  return (
    <div className="g2">
      <div className="stack">
        {PROFESSIONALS.map((p) => (
          <Card key={p.id} title={p.name} right={<Badge tone="amber">SAMPLE · not verified</Badge>}>
            <p><b>{p.role}</b></p><small className="muted">{p.mode} · {p.lang}</small>
            <div style={{ marginTop: 10 }}><button className="btn ghost sm" onClick={() => setReqs([{ id: uid("REQ"), pro: p.name, role: p.role, at: stamp() }, ...reqs])}>Request a session (simulation)</button></div>
          </Card>
        ))}
      </div>
      <div className="stack">
        <Card title="My requests">
          {reqs.length === 0 && <Empty>No requests yet.</Empty>}
          {reqs.map((r) => <div className="item" key={r.id}><b>{r.pro}</b><small>{r.role} · {r.at} · Status: Not sent (simulation)</small></div>)}
        </Card>
        <Note>In the live product, professionals appear only after their qualifications are verified by an administrator. Clinical rehabilitation and treatment plans stay with qualified clinicians such as physiotherapists.</Note>
      </div>
    </div>
  );
}

/* ---------------- Devices ---------------- */
function Devices() {
  return (
    <div className="stack">
      <Note>No device is connected, and none will be unless you approve it. Manual entry works today. Each integration below needs an official API, developer approval and your explicit permission, and you can disconnect at any time.</Note>
      <div className="g2">
        {DEVICES.map((d) => (
          <Card key={d.id} title={d.name} right={<Badge tone="grey">Not connected</Badge>}>
            <p className="hld">{d.how}</p>
            <small className="muted">Adapter status: documented in docs/ARCHITECTURE.md, not implemented.</small>
          </Card>
        ))}
      </div>
    </div>
  );
}

/* ---------------- Profile ---------------- */
function Profile({ profile, setProfile }) {
  const set = (k, v) => setProfile({ ...profile, [k]: v });
  const tog = (k, v) => set(k, profile[k].includes(v) ? profile[k].filter((x) => x !== v) : [...profile[k], v]);
  return (
    <Card title="My fitness profile" right={<Badge tone="green">Private · saved on this device</Badge>}>
      <div className="stack">
        <div className="formgrid">
          <Field label="Age or age range"><input value={profile.age} onChange={(e) => set("age", e.target.value)} placeholder="e.g. 34 or 60-69" /></Field>
          <Field label="Height (cm)"><input inputMode="decimal" value={profile.height} onChange={(e) => set("height", e.target.value)} /></Field>
          <Field label="Weight (kg)"><input inputMode="decimal" value={profile.weight} onChange={(e) => set("weight", e.target.value)} /></Field>
          <Field label="Experience"><select value={profile.level} onChange={(e) => set("level", e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <Field label="Preferred language"><select value={profile.lang} onChange={(e) => set("lang", e.target.value)}>{["English", "Hindi", "Marathi", "Other"].map((l) => <option key={l}>{l}</option>)}</select></Field>
        </div>
        <div><b>My goals</b><div className="chips">{GOALS.map((g) => <button type="button" key={g} className={`chip ${profile.goals.includes(g) ? "on" : ""}`} onClick={() => tog("goals", g)}>{g}</button>)}</div></div>
        <div><b>Equipment I have</b><div className="chips">{EQUIP.filter((x) => x !== "None").map((g) => <button type="button" key={g} className={`chip ${profile.equipment.includes(g) ? "on" : ""}`} onClick={() => tog("equipment", g)}>{g}</button>)}</div></div>
        <Field label="Accessibility needs (optional)"><input value={profile.access} onChange={(e) => set("access", e.target.value)} placeholder="e.g. wheelchair user, low vision" /></Field>
        <Field label="Activity restrictions you want to note (optional)"><textarea rows="2" value={profile.restrictions} onChange={(e) => set("restrictions", e.target.value)} /></Field>
        <Note>Children and teenagers should use this with a parent or guardian. Pregnant or postpartum users, and anyone recovering from an injury or illness, should check with their doctor before changing activity. This information is never shown publicly.</Note>
      </div>
    </Card>
  );
}
