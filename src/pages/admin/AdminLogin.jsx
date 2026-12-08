import PasswordInput from "../../components/PasswordInput.jsx";
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { adminApi } from "../../auth/api.js";

// Not linked from the public site. Admin sign-in always needs a password AND an authenticator code.
export default function AdminLogin() {
  const nav = useNavigate();
  const [f, setF] = useState({ identifier: "", password: "", mfa_code: "" }), [stage, setStage] = useState("creds"), [enr, setEnr] = useState(null), [err, setErr] = useState(""), [mode, setMode] = useState("login"), [rec, setRec] = useState({ email: "", token: "", new_password: "", confirm_password: "", mfa_code: "" }), [info, setInfo] = useState("");
  
  const [setupOpen, setSetupOpen] = useState(false);
  useEffect(() => { adminApi.get("/admin/setup/status").then((r) => setSetupOpen(!!r.open)).catch(() => {}); }, []);
  
  const done = (r) => { adminApi.setToken(r.access_token); nav("/admin"); };
  const submit = async (e) => {
    e.preventDefault(); setErr("");
    try {
      if (stage === "enroll") { done(await adminApi.post("/admin/auth/mfa/enable", { enrollment_token: enr.token, code: f.mfa_code })); return; }
      const r = await adminApi.post("/admin/auth/login", f);
      if (r.mfa_enrollment_required) { const s = await adminApi.post("/admin/auth/mfa/setup", { enrollment_token: r.enrollment_token }); setEnr({ token: r.enrollment_token, ...s }); setStage("enroll"); }
      else if (r.mfa_required) setStage("mfa");
      else done(r);
    } catch (x) { setErr(x.message); }
  };
  const recover = async (e) => {
    e.preventDefault(); setErr(""); setInfo("");
    try {
      if (mode === "forgot") { const r = await adminApi.post("/admin/auth/forgot-password", { email: rec.email }); setInfo(r.message + (r.dev_only ? ` DEV token: ${r.dev_only.token}` : "")); setMode("reset"); }
      else { await adminApi.post("/admin/auth/reset-password", rec); setInfo("Password updated. Sign in again."); setMode("login"); }
    } catch (x) { setErr(x.message); }
  };
  return (
    <div className="modalbg" style={{ position: "static", minHeight: "100vh", background: "#1d2447" }}>
      <div className="modal">
        <h2>Administrator sign-in</h2>
        {mode === "login" ? (
          <form className="formcol" onSubmit={submit}>
            {stage === "creds" && <><label className="field"><span>Admin email or ID</span><input value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} autoComplete="username" required /></label>
              <label className="field"><span>Password</span><PasswordInput value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required /></label></>}
            {stage === "enroll" && <><p>First sign-in: add this key to an authenticator app (Google Authenticator, Authy, 1Password…), then enter the 6-digit code.</p><code style={{ wordBreak: "break-all" }}>{enr.secret}</code></>}
            {(stage === "mfa" || stage === "enroll") && <label className="field"><span>6-digit authenticator code</span><input value={f.mfa_code} onChange={(e) => setF({ ...f, mfa_code: e.target.value })} inputMode="numeric" maxLength={6} autoFocus required /></label>}
            {err && <p className="errmsg" role="alert">{err}</p>}{info && <p className="okmsg">{info}</p>}
            <button className="btn">{stage === "creds" ? "Continue" : "Sign in"}</button>
            <button type="button" className="btn ghost sm" onClick={() => { setMode("forgot"); setErr(""); }}>Forgot password</button>
          </form>
        ) : (
          <form className="formcol" onSubmit={recover}>
            {mode === "forgot" ? <label className="field"><span>Administrator email</span><input type="email" value={rec.email} onChange={(e) => setRec({ ...rec, email: e.target.value })} required /></label> : <>
              {["token", "new_password", "confirm_password", "mfa_code"].map((k) => <label key={k} className="field"><span>{k === "mfa_code" ? "Authenticator code (only if you enabled one)" : k.replace("_", " ")}</span>{k.includes("password") ? <PasswordInput value={rec[k]} onChange={(e) => setRec({ ...rec, [k]: e.target.value })} required /> : <input value={rec[k]} onChange={(e) => setRec({ ...rec, [k]: e.target.value })} required={k !== "mfa_code"} />}</label>)}</>}
            {err && <p className="errmsg">{err}</p>}{info && <p className="okmsg">{info}</p>}
            <button className="btn">{mode === "forgot" ? "Send recovery link" : "Reset password"}</button>
            <button type="button" className="btn ghost sm" onClick={() => setMode("login")}>Back</button>
          </form>
        )}
                {setupOpen && <p className="sub" style={{ fontSize: 13 }}>No administrator exists yet. <Link to="/admin/setup">Create the administrator account</Link> (one time only).</p>}
        <p className="sub" style={{ fontSize: 12 }}>Simulation mode: email and password are enough. An authenticator is only needed in production.</p>
      </div>
    </div>
  );
}
