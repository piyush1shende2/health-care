import PasswordInput from "../../components/PasswordInput.jsx";
import { useCallback, useEffect, useState } from "react";
import { Navigate, Link } from "react-router-dom";
import { Page, Card, Badge, Field, Empty } from "../../components/ui.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { userApi, tone, label, fileToBase64 } from "../../auth/api.js";
import RolePicker from "../../auth/RolePicker.jsx";
import ProfileForm from "../../auth/ProfileForm.jsx";
import VerifyPanel from "./VerifyPanel.jsx";
import LocationFields, { EMPTY_LOCATION } from "../../components/LocationFields.jsx";

const TABS = ["Overview", "My Profiles", "Verification Centre", "My Documents", "Notifications", "Messages", "Connections", "Security", "Privacy and Consent", "Login Activity", "Help and Support", "Settings"];

export default function Dashboard() {
  const { user, ready, logout, reload } = useAuth();
  const [tab, setTab] = useState("Overview"), [profiles, setProfiles] = useState([]), [active, setActive] = useState(null), [err, setErr] = useState("");
  const load = useCallback(async () => { const r = await userApi.get("/users/me/profiles"); setProfiles(r.profiles); setActive(r.active_profile_id); }, []);
  useEffect(() => { if (user) load().catch((e) => setErr(e.message)); }, [user, load]);
  if (!ready) return <Page title="Loading…" />;
  if (!user) return <Navigate to="/login" state={{ from: "/account" }} replace />;
  const cur = profiles.find((p) => p.id === active);
  const switchTo = async (id) => { try { await userApi.post(`/users/me/profiles/${id}/switch`); await load(); } catch (e) { setErr(e.message); } };

  return (
    <Page eyebrow={user.account_no} title={`Hello, ${user.full_name.split(" ")[0]}`} sub={cur ? `Active profile: ${cur.role.name}` : "Choose an approved profile to work as, or keep browsing as yourself."}>
      <div className="chips tabs" role="tablist">{TABS.map((t) => <button key={t} role="tab" aria-selected={tab === t} className={`chip ${tab === t ? "on" : ""}`} onClick={() => setTab(t)}>{t}</button>)}
        <button className="chip" onClick={logout}>Sign out</button></div>
      {err && <p className="errmsg" role="alert">{err}</p>}
      <div style={{ marginTop: 18 }}>
        {tab === "Overview" && <Overview user={user} profiles={profiles} cur={cur} setTab={setTab} switchTo={switchTo} />}
        {tab === "My Profiles" && <Profiles profiles={profiles} active={active} switchTo={switchTo} load={load} />}
        {tab === "Verification Centre" && <><VerifyPanel onChange={reload} /><h3 style={{ marginTop: 24 }}>Profile verification</h3>{profiles.map((p) => <div key={p.id} className="row" style={{ marginTop: 8 }}><span style={{ minWidth: 220 }}>{p.role.name}</span><Badge tone={tone(p.status)}>{label(p.status)}</Badge><Badge tone={tone(p.verification_status)}>{label(p.verification_status)}</Badge></div>)}</>}
        {tab === "My Documents" && <Documents />}
        {tab === "Notifications" && <Notifications />}
        {tab === "Messages" && <Card title="Messages"><Empty>Messaging between profiles is not built yet. Nothing is sent or stored.</Empty></Card>}
        {tab === "Connections" && <Card title="Connections"><Empty>Connections are not built yet. They will be opt-in and tied to a specific profile.</Empty></Card>}
        {tab === "Security" && <Security />}
        {tab === "Privacy and Consent" && <Privacy user={user} />}
        {tab === "Login Activity" && <Activity />}
        {tab === "Help and Support" && <Support profiles={profiles} />}
        {tab === "Settings" && <Settings user={user} reload={reload} logout={logout} />}
      </div>
    </Page>
  );
}

function Overview({ user, profiles, cur, setTab, switchTo }) {
  const pending = profiles.filter((p) => p.status === "PENDING_VERIFICATION").length;
  return (
    <div className="g2">
      <Card title="Account overview">
        <p><b>{user.full_name}</b> · {user.account_no} <Badge tone={tone(user.account_status)}>{label(user.account_status)}</Badge></p>
        <p>Mobile: {user.mobile ? <>{user.mobile.value} <Badge tone={tone(user.mobile.status)}>{label(user.mobile.status)}</Badge></> : "not added"}</p>
        <p>Email: {user.email ? <>{user.email.value} <Badge tone={tone(user.email.status)}>{label(user.email.status)}</Badge></> : "not added"}</p>
        <p>Identity: <Badge tone={tone(user.identity_status)}>{label(user.identity_status)}</Badge></p>
        {pending > 0 && <p className="simnote">{pending} profile{pending > 1 ? "s are" : " is"} waiting for administrator review.</p>}
      </Card>
      <Card title="Switch profile" right={<button className="btn sm" onClick={() => setTab("My Profiles")}>+ Add Another Profile</button>}>
        {profiles.filter((p) => p.status === "APPROVED").length === 0 ? <Empty>No approved profiles yet.</Empty> : profiles.filter((p) => p.status === "APPROVED").map((p) => (
          <div key={p.id} className={`profcard ${cur?.id === p.id ? "active" : ""}`} style={{ marginBottom: 8 }}>
            <span><b>{p.role.name}</b><br /><small>{p.permissions.length} permission{p.permissions.length === 1 ? "" : "s"} available</small></span>
            {cur?.id === p.id ? <Badge tone="green">Active</Badge> : <button className="btn ghost sm" onClick={() => switchTo(p.id)}>Switch</button>}
          </div>))}
      </Card>
      {cur && <Card title={`${cur.role.name} dashboard`}><p>Permissions on this profile:</p><div className="chips">{cur.permissions.map((c) => <span key={c} className="badge blue">{c}</span>)}</div>
        <p className="sub" style={{ fontSize: 13 }}>Feature screens for each role plug into these permissions; they are enforced by the server.</p></Card>}
    </div>
  );
}

function Profiles({ profiles, active, switchTo, load }) {
  const [adding, setAdding] = useState(false), [picked, setPicked] = useState([]), [err, setErr] = useState(""), [open, setOpen] = useState(null);
  const add = async () => { try { await userApi.post("/users/me/roles", { role_ids: picked }); setPicked([]); setAdding(false); await load(); } catch (e) { setErr(e.message); } };
  const remove = async (id) => { if (!confirm("Remove this profile from your account?")) return; try { await userApi.del(`/users/me/roles/${id}`); await load(); } catch (e) { setErr(e.message); } };
  return (
    <>
      <div className="row" style={{ marginBottom: 14 }}><button className="btn" onClick={() => setAdding(!adding)}>+ Add Another Profile</button></div>
      {adding && <Card title="Choose additional roles"><RolePicker selected={picked} onChange={setPicked} exclude={profiles.map((p) => p.role.id)} />{err && <p className="errmsg">{err}</p>}
        <button className="btn" style={{ marginTop: 14 }} disabled={!picked.length} onClick={add}>Add {picked.length} profile{picked.length === 1 ? "" : "s"}</button></Card>}
      {profiles.length === 0 && <Empty>No profiles yet. Add the roles you serve.</Empty>}
      {profiles.map((p) => (
        <div key={p.id} style={{ marginBottom: 12 }}>
          <div className={`profcard ${active === p.id ? "active" : ""}`}>
            <span><b>{p.role.name}</b> <Badge tone={tone(p.status)}>{label(p.status)}</Badge> {p.role.requires_verification && <Badge tone={tone(p.verification_status)}>Verification: {label(p.verification_status)}</Badge>}
              {p.denied_permissions.length > 0 && <Badge tone="red">Some actions restricted</Badge>}{p.admin_note && <><br /><small>Admin note: {p.admin_note}</small></>}</span>
            <span className="row">
              {p.status === "APPROVED" && active !== p.id && <button className="btn ghost sm" onClick={() => switchTo(p.id)}>Switch</button>}
              <button className="btn ghost sm" onClick={() => setOpen(open === p.id ? null : p.id)}>{open === p.id ? "Close" : "Details"}</button>
              {!["FROZEN", "SUSPENDED"].includes(p.status) && <button className="btn ghost sm" onClick={() => remove(p.id)}>Remove</button>}
            </span>
          </div>
          {open === p.id && <ProfileForm profile={p} onChanged={load} />}
        </div>))}
    </>
  );
}

function Documents() {
  const [docs, setDocs] = useState([]), [lab, setLab] = useState(""), [err, setErr] = useState("");
  const load = () => userApi.get("/users/me/documents").then((r) => setDocs(r.documents));
  useEffect(() => { load(); }, []);
  const up = async (file) => { if (!file) return; try { await userApi.post("/users/me/documents", { label: lab || file.name, filename: file.name, data_base64: await fileToBase64(file) }); setErr(""); load(); } catch (e) { setErr(e.message); } };
  const dl = async (d) => { const r = await userApi.get(`/users/me/documents/${d.id}/download`); const a = document.createElement("a"); a.href = `data:${r.mime};base64,${r.data_base64}`; a.download = r.filename || "document"; a.click(); };
  return (
    <Card title="My documents">
      <p className="sub">Documents are encrypted on the server and visible only to you and administrators reviewing your applications. Upload profile-specific files from the profile itself.</p>
      <div className="row"><input placeholder="Label (optional)" value={lab} onChange={(e) => setLab(e.target.value)} style={{ maxWidth: 240 }} /><input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => up(e.target.files[0])} style={{ maxWidth: 280 }} /></div>
      {err && <p className="errmsg">{err}</p>}
      {docs.length === 0 ? <Empty>No documents yet.</Empty> : <div className="tablewrap"><table><thead><tr><th>Label</th><th>Type</th><th>Size</th><th>Uploaded</th><th /></tr></thead><tbody>{docs.map((d) => <tr key={d.id}><td>{d.label}</td><td>{d.mime}</td><td>{Math.round(d.size / 1024)} KB</td><td>{new Date(d.uploaded_at).toLocaleString()}</td>
        <td><button className="btn ghost sm" onClick={() => dl(d)}>Download</button> <button className="btn ghost sm" onClick={async () => { await userApi.del(`/users/me/documents/${d.id}`); load(); }}>Delete</button></td></tr>)}</tbody></table></div>}
    </Card>
  );
}

function Notifications() {
  const [list, setList] = useState([]);
  const load = () => userApi.get("/users/me/notifications").then((r) => setList(r.notifications));
  useEffect(() => { load(); }, []);
  return <Card title="Notifications">{list.length === 0 ? <Empty>Nothing yet.</Empty> : list.map((n) => (
    <div key={n.id} className="profcard" style={{ marginBottom: 8, opacity: n.read_at ? 0.65 : 1 }}><span><b>{n.title}</b><br /><small>{n.body}</small><br /><small>{new Date(n.created_at).toLocaleString()}</small></span>
      {!n.read_at && <button className="btn ghost sm" onClick={async () => { await userApi.post(`/users/me/notifications/${n.id}/read`); load(); }}>Mark read</button>}</div>))}</Card>;
}

function Security() {
  const [f, setF] = useState({ current_password: "", new_password: "", confirm_password: "" }), [msg, setMsg] = useState(null), [sessions, setSessions] = useState([]);
  const load = () => userApi.get("/users/me/sessions").then((r) => setSessions(r.sessions));
  useEffect(() => { load(); }, []);
  const change = async (e) => { e.preventDefault(); try { await userApi.post("/users/me/password", f); setMsg({ ok: true, t: "Password changed. Other devices were signed out." }); setF({ current_password: "", new_password: "", confirm_password: "" }); load(); } catch (x) { setMsg({ ok: false, t: x.message }); } };
  return (
    <div className="g2">
      <Card title="Change password"><form className="formcol" onSubmit={change}>
        {["current_password", "new_password", "confirm_password"].map((k) => <Field key={k} label={label(k)}><PasswordInput value={f[k]} onChange={(e) => setF({ ...f, [k]: e.target.value })} autoComplete={k === "current_password" ? "current-password" : "new-password"} required /></Field>)}
        {msg && <p className={msg.ok ? "okmsg" : "errmsg"}>{msg.t}</p>}<button className="btn">Update password</button></form></Card>
      <Card title="Signed-in devices" right={<button className="btn ghost sm" onClick={async () => { await userApi.post("/users/me/sessions/revoke-others"); load(); }}>Sign out other devices</button>}>
        {sessions.map((s) => <p key={s.id}>{s.current && <Badge tone="green">This device</Badge>} {s.user_agent?.slice(0, 60) || "Unknown device"}<br /><small>{s.ip} · last active {new Date(s.last_seen_at || s.created_at).toLocaleString()}</small></p>)}</Card>
    </div>
  );
}

const Privacy = ({ user }) => <Card title="Privacy and consent"><p>Privacy terms accepted when you registered on {new Date(user.created_at).toLocaleDateString()}.</p>
  <ul><li>Each profile's information is visible only to you and to administrators who review it.</li><li>One profile's private details are never shown through another profile.</li><li>Your Aadhaar number is optional, shown only masked, and encrypted on the server. You can remove it from the Verification Centre.</li></ul></Card>;

function Activity() {
  const [ev, setEv] = useState([]); useEffect(() => { userApi.get("/users/me/login-activity").then((r) => setEv(r.events)); }, []);
  return <Card title="Login activity">{ev.length === 0 ? <Empty>No activity.</Empty> : <div className="tablewrap"><table><thead><tr><th>Event</th><th>IP</th><th>Time</th></tr></thead><tbody>{ev.map((e, i) => <tr key={i}><td>{label(e.event)}</td><td>{e.ip}</td><td>{new Date(e.created_at).toLocaleString()}</td></tr>)}</tbody></table></div>}</Card>;
}

function Support({ profiles }) {
  const [m, setM] = useState(""), [pid, setPid] = useState(""), [res, setRes] = useState(null);
  const send = async () => { try { await userApi.post("/users/me/appeals", { message: m, profile_id: pid || undefined }); setRes({ ok: true, t: "Sent. An administrator will review it." }); setM(""); } catch (e) { setRes({ ok: false, t: e.message }); } };
  return <Card title="Help, review requests and appeals"><p className="sub">If a profile was rejected, frozen or restricted, explain why it should be reviewed. For emergencies call <a href="tel:112">112</a>.</p>
    <div className="formcol"><Field label="About"><select value={pid} onChange={(e) => setPid(e.target.value)}><option value="">My account in general</option>{profiles.map((p) => <option key={p.id} value={p.id}>{p.role.name}</option>)}</select></Field>
      <Field label="Message"><textarea rows={4} value={m} onChange={(e) => setM(e.target.value)} /></Field>{res && <p className={res.ok ? "okmsg" : "errmsg"}>{res.t}</p>}<button className="btn" onClick={send}>Send</button></div></Card>;
}

function Settings({ user, reload, logout }) {
  const [f, setF] = useState({ full_name: user.full_name, preferred_language: user.preferred_language || "" }), [loc, setLoc] = useState({ ...EMPTY_LOCATION, ...Object.fromEntries(Object.entries(user.address || {}).map(([k, x]) => [k, x ?? ""])) }), [msg, setMsg] = useState(null), [pw, setPw] = useState("");
  const save = async (e) => { e.preventDefault(); try { await userApi.patch("/users/me", { full_name: f.full_name, preferred_language: f.preferred_language, address: Object.fromEntries(Object.entries(loc).map(([k, x]) => [k, String(x).trim() === "" ? null : x])) }); await reload(); setMsg({ ok: true, t: "Saved" }); } catch (x) { setMsg({ ok: false, t: x.message }); } };
  const deact = async () => { if (!confirm("Deactivate your account? You will be signed out and an administrator must restore it.")) return; try { await userApi.post("/users/me/deactivate", { password: pw }); await logout(); } catch (x) { setMsg({ ok: false, t: x.message }); } };
  return <div className="g2"><Card title="Account settings"><form className="formcol" onSubmit={save}>
    {[["full_name", "Full name"], ["preferred_language", "Preferred language"]].map(([k, l]) => <Field key={k} label={l}><input value={f[k] ?? ""} onChange={(e) => setF({ ...f, [k]: e.target.value })} /></Field>)}
    <LocationFields value={loc} onChange={setLoc} />
    {msg && <p className={msg.ok ? "okmsg" : "errmsg"}>{msg.t}</p>}<button className="btn">Save</button></form></Card>
    <Card title="Account deactivation"><p className="sub">Deactivating signs you out everywhere. Contact an administrator or use an appeal to restore it.</p><Field label="Confirm with your password"><PasswordInput value={pw} onChange={(e) => setPw(e.target.value)} /></Field><button className="btn red" style={{ marginTop: 10 }} disabled={!pw} onClick={deact}>Deactivate my account</button></Card></div>;
}
void Link;
