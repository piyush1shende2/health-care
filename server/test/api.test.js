function Security() {
  const [d, setD] = useState(null), [mine, setMine] = useState([]), [admins, setAdmins] = useState([]);
  const load = () => { adminApi.get("/admin/security").then(setD); adminApi.get("/admin/auth/sessions").then((r) => setMine(r.sessions)); adminApi.get("/admin/admins").then((r) => setAdmins(r.admins)).catch(() => {}); };
  useEffect(load, []);
  if (!d) return <p>Loading…</p>;
  return <>
    <div className="g3"><div className="stat"><b>{d.failed_logins_24h}</b><small>Failed sign-ins (24h)</small></div><div className="stat"><b>{d.admin_sessions.length}</b><small>Active admin sessions</small></div><div className="stat"><b>{d.audit_chain.ok ? "OK" : "BROKEN"}</b><small>Audit chain</small></div></div>
    <h3 style={{ marginTop: 20 }}>My sessions</h3>{mine.map((s) => <p key={s.id}>{s.current && <Badge tone="green">This session</Badge>} {s.ip} · {dt(s.created_at)} {!s.current && <button className="btn ghost sm" onClick={async () => { await adminApi.del(`/admin/auth/sessions/${s.id}`); load(); }}>Revoke</button>}</p>)}
    <button className="btn ghost sm" onClick={async () => { await adminApi.post("/admin/auth/logout-all"); location.href = "/admin/login"; }}>Log out of all sessions</button>
    {admins.length > 0 && <><h3 style={{ marginTop: 20 }}>Administrators</h3>{admins.map((a) => <p key={a.id}>{a.admin_code} · {a.email} {a.is_super ? <Badge tone="blue">Super Admin</Badge> : <small>{a.permissions.join(", ")}</small>} {!a.mfa_enabled && <Badge tone="amber">MFA not enrolled</Badge>}</p>)}
      <p className="sub" style={{ fontSize: 13 }}>This system allows exactly one administrator account. Additional admins cannot be invited or created.</p></>}
    <h3 style={{ marginTop: 20 }}>Recent security events</h3><div className="tablewrap"><table><tbody>{d.events.map((e, i) => <tr key={i}><td>{dt(e.created_at)}</td><td>{e.subject_type}</td><td>{label(e.event)}</td><td>{e.ip}</td></tr>)}</tbody></table></div></>;
}