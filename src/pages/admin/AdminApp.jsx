import { useEffect, useState, useCallback } from "react";
import { Navigate, useNavigate } from "react-router-dom";
import { adminApi, tone, label } from "../../auth/api.js";
import { Badge, Bars, Empty } from "../../components/ui.jsx";

const NAV = ["Overview", "User Management", "Profile Management", "Role Management", "Verification Centre", "Document Review", "Organisation Management", "Approval Requests", "Suspended Accounts", "Frozen Profiles", "Reports and Analytics", "Notifications", "Audit Logs", "Security Centre", "System Settings"];
const dt = (s) => new Date(s).toLocaleString();

function Reason({ title, onSubmit, onClose, extra }) {
  const [r, setR] = useState(""), [x, setX] = useState(""), [err, setErr] = useState("");
  return (
    <div className="modalbg" role="dialog" aria-modal="true"><div className="modal">
      <h3>{title}</h3>
      {extra && <label className="field"><span>{extra.label}</span><select value={x} onChange={(e) => setX(e.target.value)}><option value="">Select…</option>{extra.options.map((o) => <option key={o}>{o}</option>)}</select></label>}
      <label className="field"><span>Reason (recorded in the audit log and shown to the user)</span><textarea rows={4} value={r} onChange={(e) => setR(e.target.value)} /></label>
      {err && <p className="errmsg">{err}</p>}
      <div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={async () => { try { await onSubmit(r, x); onClose(); } catch (e) { setErr(e.message); } }}>Confirm</button><button className="btn ghost" onClick={onClose}>Cancel</button></div>
    </div></div>
  );
}

function UserDetail({ id, onClose, onChanged }) {
  const [d, setD] = useState(null), [docs, setDocs] = useState([]), [modal, setModal] = useState(null), [err, setErr] = useState("");
  const load = useCallback(async () => { try { setD(await adminApi.get(`/admin/users/${id}`)); setDocs((await adminApi.get(`/admin/users/${id}/documents`).catch(() => ({ documents: [] }))).documents); } catch (e) { setErr(e.message); } }, [id]);
  useEffect(() => { load(); }, [load]);
  if (err) return <div className="drawer"><p className="errmsg">{err}</p></div>;
  if (!d) return <div className="drawer">Loading…</div>;
  const act = (title, path, extra) => setModal({ title, extra, submit: async (reason, x) => { await adminApi.post(path, { reason, ...(extra ? { permission: x } : {}) }); await load(); onChanged?.(); } });
  const view = async (doc) => { const r = await adminApi.get(`/admin/documents/${doc.id}/download`); const a = document.createElement("a"); a.href = `data:${r.mime};base64,${r.data_base64}`; a.target = "_blank"; a.download = r.filename || doc.label; a.click(); };
  const a = d.account;
  return (
    <div className="drawer">
      <div className="row" style={{ justifyContent: "space-between" }}><h3>{a.full_name} · {a.account_no} <Badge tone={tone(a.account_status)}>{label(a.account_status)}</Badge></h3><button className="btn ghost sm" onClick={onClose}>Close</button></div>
      <p>Mobile: {d.mobile?.value || "—"} {d.mobile && <Badge tone={tone(d.mobile.status)}>{label(d.mobile.status)}</Badge>} · Email: {d.email?.value || "—"} {d.email && <Badge tone={tone(d.email.status)}>{label(d.email.status)}</Badge>}</p>
      <p>Identity: {d.identity.masked || "not provided"} <Badge tone={tone(d.identity.status)}>{d.identity.status === "FORMAT_ACCEPTED" ? "Format accepted – not officially verified" : label(d.identity.status)}</Badge></p>
      {a.status_reason && <p className="simnote">Status reason: {a.status_reason}</p>}
      <div className="row">
        {a.account_status === "ACTIVE" ? <><button className="btn red sm" onClick={() => act("Suspend account", `/admin/users/${id}/suspend`)}>Suspend account</button><button className="btn ghost sm" onClick={() => act("Deactivate account", `/admin/users/${id}/deactivate`)}>Deactivate</button></> : <button className="btn sm" onClick={() => act("Restore account", `/admin/users/${id}/restore`)}>Restore account</button>}
      </div>
      <h4>Profiles</h4>
      {d.profiles.map((p) => (
        <div key={p.id} className="profcard" style={{ marginBottom: 8 }}>
          <span><b>{p.role.name}</b> <Badge tone={tone(p.status)}>{label(p.status)}</Badge> <Badge tone={tone(p.verification_status)}>{label(p.verification_status)}</Badge>
            <br /><small>{Object.entries(p.data).map(([k, v]) => `${label(k)}: ${v}`).join(" · ")}</small>{p.denied_permissions.length > 0 && <><br /><small>Denied: {p.denied_permissions.join(", ")}</small></>}</span>
          <span className="row">
            {["SUBMITTED", "PENDING_VERIFICATION", "REJECTED"].includes(p.status) && <button className="btn sm" onClick={() => act(`Approve ${p.role.name}`, `/admin/profiles/${p.id}/approve`)}>Approve</button>}
            {["SUBMITTED", "PENDING_VERIFICATION"].includes(p.status) && <><button className="btn red sm" onClick={() => act("Reject application", `/admin/profiles/${p.id}/reject`)}>Reject</button><button className="btn ghost sm" onClick={() => act("Request documents", `/admin/profiles/${p.id}/request-documents`)}>Request documents</button></>}
            {["APPROVED", "REJECTED", "SUBMITTED"].includes(p.status) && <button className="btn ghost sm" onClick={() => act("Mark verification pending", `/admin/profiles/${p.id}/mark-pending`)}>Mark pending</button>}
            {["DRAFT", "SUBMITTED", "PENDING_VERIFICATION", "APPROVED"].includes(p.status) && <button className="btn ghost sm" onClick={() => act("Freeze profile", `/admin/profiles/${p.id}/freeze`)}>Freeze</button>}
            {["FROZEN", "SUSPENDED"].includes(p.status) ? <button className="btn sm" onClick={() => act("Restore profile", `/admin/profiles/${p.id}/restore`)}>Restore</button> : <button className="btn ghost sm" onClick={() => act("Suspend profile", `/admin/profiles/${p.id}/suspend`)}>Suspend</button>}
            {p.permissions.length > 0 && <button className="btn ghost sm" onClick={() => act("Deny a permission", `/admin/profiles/${p.id}/deny-permission`, { label: "Permission to deny", options: p.permissions })}>Deny permission</button>}
            {p.denied_permissions.map((c) => <button key={c} className="btn ghost sm" onClick={() => setModal({ title: `Allow ${c} again`, submit: async (reason) => { await adminApi.post(`/admin/profiles/${p.id}/allow-permission`, { reason, permission: c }); await load(); } })}>Allow {c}</button>)}
          </span>
        </div>))}
      <h4>Documents</h4>{docs.length === 0 ? <Empty>None (or you lack document access).</Empty> : docs.map((x) => <p key={x.id}>{x.label} · {Math.round(x.size / 1024)} KB <button className="btn ghost sm" onClick={() => view(x)}>Open (logged)</button></p>)}
      <h4>Account history</h4><div className="tablewrap"><table><tbody>{d.status_history.map((h, i) => <tr key={i}><td>{dt(h.created_at)}</td><td>{h.from_status || "—"} → {h.to_status}</td><td>{h.actor_type}</td><td>{h.reason}</td></tr>)}</tbody></table></div>
      <h4>Login activity</h4><div className="tablewrap"><table><tbody>{d.login_activity.slice(0, 10).map((h, i) => <tr key={i}><td>{dt(h.created_at)}</td><td>{label(h.event)}</td><td>{h.ip}</td></tr>)}</tbody></table></div>
      {d.appeals.length > 0 && <><h4>Appeals</h4>{d.appeals.map((x) => <p key={x.id}><Badge tone={x.status === "OPEN" ? "amber" : "grey"}>{x.status}</Badge> {x.message}</p>)}</>}
      {modal && <Reason title={modal.title} extra={modal.extra} onSubmit={modal.submit} onClose={() => setModal(null)} />}
    </div>
  );
}

function Users({ fixedStatus }) {
  const [q, setQ] = useState(""), [status, setStatus] = useState(fixedStatus || ""), [role, setRole] = useState(""), [ver, setVer] = useState(""), [data, setData] = useState(null), [sel, setSel] = useState(null), [err, setErr] = useState("");
  const load = useCallback(async () => { try { setData(await adminApi.get(`/admin/users?${new URLSearchParams({ q, status, role, verification: ver })}`)); setErr(""); } catch (e) { setErr(e.message); } }, [q, status, role, ver]);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      <div className="row"><input placeholder="Search name, user ID, mobile, email" value={q} onChange={(e) => setQ(e.target.value)} style={{ maxWidth: 300 }} />
        {!fixedStatus && <select value={status} onChange={(e) => setStatus(e.target.value)} style={{ maxWidth: 170 }}><option value="">Any account status</option>{["ACTIVE", "SUSPENDED", "FROZEN", "DEACTIVATED", "PENDING_REVIEW"].map((s) => <option key={s}>{s}</option>)}</select>}
        <select value={ver} onChange={(e) => setVer(e.target.value)} style={{ maxWidth: 190 }}><option value="">Any verification</option>{["NOT_STARTED", "PENDING", "UNDER_REVIEW", "VERIFIED", "FAILED", "EXPIRED"].map((s) => <option key={s}>{s}</option>)}</select>
        <input placeholder="Role slug (e.g. patient)" value={role} onChange={(e) => setRole(e.target.value)} style={{ maxWidth: 190 }} /></div>
      {err && <p className="errmsg">{err}</p>}
      {data && <div className="tablewrap"><table><thead><tr><th>ID</th><th>Name</th><th>Status</th><th>Mobile</th><th>Email</th><th>Profiles</th><th /></tr></thead><tbody>
        {data.users.map((u) => <tr key={u.id}><td>{u.account_no}</td><td>{u.full_name}</td><td><Badge tone={tone(u.account_status)}>{label(u.account_status)}</Badge></td><td>{label(u.mobile_status)}</td><td>{label(u.email_status)}</td>
          <td>{u.profiles.map((p, i) => <div key={i}><small>{p.role} – {label(p.status)}</small></div>)}</td><td><button className="btn ghost sm" onClick={() => setSel(u.id)}>Review</button></td></tr>)}</tbody></table>{data.users.length === 0 && <Empty>No users match.</Empty>}</div>}
      {sel && <UserDetail id={sel} onClose={() => setSel(null)} onChanged={load} />}
    </>
  );
}

function Queue({ initial, appeals, locked }) {
  const [st, setSt] = useState(initial), [data, setData] = useState(null), [sel, setSel] = useState(null), [modal, setModal] = useState(null);
  const load = useCallback(async () => setData(await adminApi.get(`/admin/approvals?status=${st}`)), [st]);
  useEffect(() => { load(); }, [load]);
  return (
    <>
      {!locked && <select value={st} onChange={(e) => setSt(e.target.value)} style={{ maxWidth: 240 }}>{["PENDING_VERIFICATION", "SUBMITTED", "APPROVED", "REJECTED", "FROZEN", "SUSPENDED", "DRAFT", "EXPIRED"].map((s) => <option key={s}>{s}</option>)}</select>}
      {data && (data.profiles.length === 0 ? <Empty>No {label(st).toLowerCase()} profiles.</Empty> : <div className="tablewrap"><table><thead><tr><th>User</th><th>Role</th><th>Submitted</th><th /></tr></thead><tbody>
        {data.profiles.map((p) => <tr key={p.id}><td>{p.full_name} · {p.account_no}</td><td>{p.role}</td><td>{p.submitted_at ? dt(p.submitted_at) : "—"}</td><td><button className="btn sm" onClick={() => setSel(p.user_id)}>Review</button></td></tr>)}</tbody></table></div>)}
      {appeals && data && <><h3 style={{ marginTop: 22 }}>Open appeals</h3>{data.appeals.length === 0 ? <Empty>None.</Empty> : data.appeals.map((a) => <div key={a.id} className="profcard" style={{ marginBottom: 8 }}><span><b>{a.full_name}</b> · {a.account_no}<br />{a.message}</span><span className="row"><button className="btn ghost sm" onClick={() => setSel(a.user_id)}>View user</button><button className="btn sm" onClick={() => setModal(a)}>Resolve</button></span></div>)}</>}
      {sel && <UserDetail id={sel} onClose={() => setSel(null)} onChanged={load} />}
      {modal && <Reason title="Resolve appeal (the user is notified)" onSubmit={async (r) => { await adminApi.post(`/admin/appeals/${modal.id}/resolve`, { reason: r }); load(); }} onClose={() => setModal(null)} />}
    </>
  );
}

function Overview() {
  const [d, setD] = useState(null); useEffect(() => { adminApi.get("/admin/dashboard").then(setD); }, []);
  if (!d) return <p>Loading…</p>;
  const tiles = [["Total users", d.total_users], ["Active users", d.active_users], ["Suspended users", d.suspended_users], ["Frozen profiles", d.frozen_profiles], ["Pending verifications", d.pending_verifications], ["Approved profiles", d.approved_profiles], ["Rejected applications", d.rejected_applications], ["Organisations", d.organisations], ["Active roles", d.active_roles], ["Open appeals", d.open_appeals]];
  return <><div className="g3">{tiles.map(([l, v]) => <div className="stat" key={l}><b>{v}</b><small>{l}</small></div>)}</div>
    <h3 style={{ marginTop: 22 }}>Recent activity</h3><div className="tablewrap"><table><tbody>{d.recent.map((r, i) => <tr key={i}><td>{dt(r.created_at)}</td><td>{label(r.action)}</td><td>{r.reason}</td></tr>)}</tbody></table></div></>;
}

function Reports() {
  const [d, setD] = useState(null); useEffect(() => { adminApi.get("/admin/dashboard").then(setD); }, []);
  if (!d) return <p>Loading…</p>;
  return <><h3>Profiles per role (top 10)</h3>{d.by_role.length ? <Bars data={d.by_role.map((r) => ({ label: r.name.slice(0, 14), value: r.total }))} /> : <Empty>No profiles yet.</Empty>}</>;
}

function Roles() {
  const [data, setData] = useState(null), [ed, setEd] = useState(null), [err, setErr] = useState(""), [nn, setNn] = useState({ name: "", category_id: "" });
  const load = useCallback(async () => setData(await adminApi.get("/admin/roles")), []);
  useEffect(() => { load(); }, [load]);
  const save = async () => {
    try { await adminApi.patch(`/admin/roles/${ed.id}`, { name: ed.name, description: ed.description, is_active: ed.is_active, requires_verification: ed.requires_verification,
      onboarding_schema: JSON.parse(ed.schemaText), required_documents: ed.docsText.split("\n").map((s) => s.trim()).filter(Boolean), permissions: ed.permissions }); setEd(null); setErr(""); load(); } catch (e) { setErr(e.message); }
  };
  const create = async () => { try { await adminApi.post("/admin/roles", nn); setNn({ name: "", category_id: "" }); load(); } catch (e) { setErr(e.message); } };
  if (!data) return <p>Loading…</p>;
  return (
    <>
      <div className="row"><input placeholder="New role name" value={nn.name} onChange={(e) => setNn({ ...nn, name: e.target.value })} style={{ maxWidth: 240 }} /><select value={nn.category_id} onChange={(e) => setNn({ ...nn, category_id: e.target.value })} style={{ maxWidth: 240 }}><option value="">Category…</option>{data.categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select><button className="btn sm" disabled={!nn.name || !nn.category_id} onClick={create}>Create role</button></div>
      {err && <p className="errmsg">{err}</p>}
      <div className="tablewrap"><table><thead><tr><th>Role</th><th>Category</th><th>Verification</th><th>Active</th><th>Holders</th><th /></tr></thead><tbody>
        {data.roles.map((r) => <tr key={r.id}><td>{r.name}</td><td>{r.category}</td><td>{r.requires_verification ? "Required" : "No"}</td><td>{r.is_active ? "Yes" : <Badge tone="grey">Off</Badge>}</td><td>{r.holders}</td>
          <td><button className="btn ghost sm" onClick={() => setEd({ ...r, schemaText: JSON.stringify(r.onboarding_schema, null, 1), docsText: r.required_documents.join("\n") })}>Edit</button></td></tr>)}</tbody></table></div>
      {ed && <div className="modalbg"><div className="modal"><h3>Edit {ed.slug}</h3>
        <label className="field"><span>Name</span><input value={ed.name} onChange={(e) => setEd({ ...ed, name: e.target.value })} /></label>
        <label className="field"><span>Description</span><textarea rows={2} value={ed.description || ""} onChange={(e) => setEd({ ...ed, description: e.target.value })} /></label>
        <label className="row"><input type="checkbox" style={{ width: 18 }} checked={ed.is_active} onChange={(e) => setEd({ ...ed, is_active: e.target.checked })} /> Available for new registrations</label>
        <label className="row"><input type="checkbox" style={{ width: 18 }} checked={ed.requires_verification} onChange={(e) => setEd({ ...ed, requires_verification: e.target.checked })} /> Requires admin verification</label>
        <label className="field"><span>Required documents (one per line)</span><textarea rows={3} value={ed.docsText} onChange={(e) => setEd({ ...ed, docsText: e.target.value })} /></label>
        <label className="field"><span>Onboarding fields (JSON: key, label, type, required, options)</span><textarea rows={8} value={ed.schemaText} onChange={(e) => setEd({ ...ed, schemaText: e.target.value })} /></label>
        <div className="field"><span>Permissions granted once the profile is approved</span><div className="chips">{data.permissions.map((p) => <button key={p} type="button" className={`chip ${ed.permissions.includes(p) ? "on" : ""}`} onClick={() => setEd({ ...ed, permissions: ed.permissions.includes(p) ? ed.permissions.filter((x) => x !== p) : [...ed.permissions, p] })}>{p}</button>)}</div></div>
        {err && <p className="errmsg">{err}</p>}<div className="row" style={{ marginTop: 12 }}><button className="btn" onClick={save}>Save</button><button className="btn ghost" onClick={() => { setEd(null); setErr(""); }}>Cancel</button></div></div></div>}
    </>
  );
}

function Audit() {
  const [logs, setLogs] = useState([]), [chain, setChain] = useState(null), [action, setAction] = useState("");
  useEffect(() => { adminApi.get(`/admin/audit-logs${action ? `?action=${action}` : ""}`).then((r) => setLogs(r.logs)); adminApi.get("/admin/audit-logs/verify").then(setChain); }, [action]);
  return <><div className="row"><input placeholder="Filter by action, e.g. PROFILE_APPROVED" value={action} onChange={(e) => setAction(e.target.value.toUpperCase())} style={{ maxWidth: 320 }} />{chain && <Badge tone={chain.ok ? "green" : "red"}>{chain.ok ? "Hash chain intact" : `Chain broken at #${chain.brokenAtSeq}`}</Badge>}</div>
    <div className="tablewrap"><table><thead><tr><th>#</th><th>When</th><th>Actor</th><th>Action</th><th>Target</th><th>Change</th><th>Reason</th></tr></thead><tbody>{logs.map((l) => <tr key={l.id}><td>{l.seq}</td><td>{dt(l.created_at)}</td><td>{l.actor_type}</td><td>{label(l.action)}</td><td>{l.target_type} {l.target_id?.slice(0, 8)}</td><td>{l.previous_status ? `${l.previous_status} → ${l.new_status}` : ""}</td><td>{l.reason}</td></tr>)}</tbody></table></div></>;
}

function Security() {
  const [d, setD] = useState(null), [mine, setMine] = useState([]), [invite, setInvite] = useState({ email: "", permissions: [] }), [msg, setMsg] = useState(""), [admins, setAdmins] = useState([]);
  const load = () => { adminApi.get("/admin/security").then(setD); adminApi.get("/admin/auth/sessions").then((r) => setMine(r.sessions)); adminApi.get("/admin/admins").then((r) => setAdmins(r.admins)).catch(() => {}); };
  useEffect(load, []);
  const PERMS = ["users.read", "users.pii", "users.manage", "profiles.review", "profiles.restrict", "roles.manage", "documents.review", "audit.read", "security.read", "settings.manage"];
  if (!d) return <p>Loading…</p>;
  return <>
    <div className="g3"><div className="stat"><b>{d.failed_logins_24h}</b><small>Failed sign-ins (24h)</small></div><div className="stat"><b>{d.admin_sessions.length}</b><small>Active admin sessions</small></div><div className="stat"><b>{d.audit_chain.ok ? "OK" : "BROKEN"}</b><small>Audit chain</small></div></div>
    <h3 style={{ marginTop: 20 }}>My sessions</h3>{mine.map((s) => <p key={s.id}>{s.current && <Badge tone="green">This session</Badge>} {s.ip} · {dt(s.created_at)} {!s.current && <button className="btn ghost sm" onClick={async () => { await adminApi.del(`/admin/auth/sessions/${s.id}`); load(); }}>Revoke</button>}</p>)}
    <button className="btn ghost sm" onClick={async () => { await adminApi.post("/admin/auth/logout-all"); location.href = "/admin/login"; }}>Log out of all sessions</button>
    {admins.length > 0 && <><h3 style={{ marginTop: 20 }}>Administrators</h3>{admins.map((a) => <p key={a.id}>{a.admin_code} · {a.email} {a.is_super ? <Badge tone="blue">Super Admin</Badge> : <small>{a.permissions.join(", ")}</small>} {!a.mfa_enabled && <Badge tone="amber">MFA not enrolled</Badge>}</p>)}
      <div className="drawer"><b>Invite an administrator (no public signup exists)</b><input placeholder="Email" value={invite.email} onChange={(e) => setInvite({ ...invite, email: e.target.value })} style={{ maxWidth: 300, margin: "8px 0" }} /><div className="chips">{PERMS.map((p) => <button key={p} className={`chip ${invite.permissions.includes(p) ? "on" : ""}`} onClick={() => setInvite({ ...invite, permissions: invite.permissions.includes(p) ? invite.permissions.filter((x) => x !== p) : [...invite.permissions, p] })}>{p}</button>)}</div>
        <button className="btn sm" style={{ marginTop: 10 }} onClick={async () => { try { const r = await adminApi.post("/admin/admins/invite", invite); setMsg(r.dev_only ? `Invitation created. DEV token: ${r.dev_only.token}` : "Invitation emailed."); } catch (e) { setMsg(e.message); } }}>Send invitation</button>{msg && <p className="okmsg">{msg}</p>}</div></>}
    <h3 style={{ marginTop: 20 }}>Recent security events</h3><div className="tablewrap"><table><tbody>{d.events.map((e, i) => <tr key={i}><td>{dt(e.created_at)}</td><td>{e.subject_type}</td><td>{label(e.event)}</td><td>{e.ip}</td></tr>)}</tbody></table></div></>;
}

function Orgs() { const [d, setD] = useState(null); useEffect(() => { adminApi.get("/admin/organisations").then(setD); }, []); return d ? <><p className="simnote">{d.note}</p>{d.organisations.length ? <table><tbody>{d.organisations.map((o) => <tr key={o.id}><td>{o.name}</td><td>{o.status}</td></tr>)}</tbody></table> : <Empty>No organisations yet.</Empty>}</> : null; }
function Settings() { const [d, setD] = useState(null); useEffect(() => { adminApi.get("/admin/settings").then(setD).catch(() => setD({ runtime: {}, settings: {} })); }, []); return d ? <><div className="stat"><b style={{ fontSize: 16 }}>{d.runtime.delivery_mode}</b><small>SMS: {d.runtime.sms_provider} · Email: {d.runtime.email_provider}</small></div><p className="sub">Delivery providers are configured through server environment variables, not from this screen.</p></> : null; }

export default function AdminApp() {
  const nav = useNavigate();
  const [state, setState] = useState("loading"), [me, setMe] = useState(null), [tab, setTab] = useState("Overview");
  useEffect(() => {
    (async () => { if (!adminApi.hasToken()) await adminApi.tryRefresh(); try { setMe(await adminApi.get("/admin/me")); setState("ok"); } catch { setState("out"); } })();
    return adminApi.onExpire(() => setState("out"));
  }, []);
  if (state === "loading") return <p style={{ padding: 30 }}>Loading…</p>;
  if (state === "out") return <Navigate to="/admin/login" replace />;
  const page = { "Overview": <Overview />, "User Management": <Users />, "Profile Management": <Queue initial="APPROVED" />, "Role Management": <Roles />, "Verification Centre": <Queue initial="PENDING_VERIFICATION" locked />,
    "Document Review": <Queue initial="PENDING_VERIFICATION" locked />, "Organisation Management": <Orgs />, "Approval Requests": <Queue initial="PENDING_VERIFICATION" appeals />, "Suspended Accounts": <Users fixedStatus="SUSPENDED" />,
    "Frozen Profiles": <Queue initial="FROZEN" locked />, "Reports and Analytics": <Reports />, "Notifications": <Queue initial="SUBMITTED" appeals locked />, "Audit Logs": <Audit />, "Security Centre": <Security />, "System Settings": <Settings /> }[tab];
  return (
    <div className="adminshell">
      <aside className="adminnav"><h2>Healthcare Connect<br /><small>{me.admin.admin_code}{me.admin.is_super ? " · Super Admin" : ""}</small></h2>
        {NAV.map((n) => <button key={n} className={tab === n ? "on" : ""} onClick={() => setTab(n)}>{n}</button>)}
        <button onClick={async () => { await adminApi.post("/admin/auth/logout").catch(() => {}); adminApi.setToken(null); nav("/admin/login"); }}>Sign out</button></aside>
      <main className="adminmain"><h1 style={{ marginTop: 0 }}>{tab}</h1>{page}</main>
    </div>
  );
}
