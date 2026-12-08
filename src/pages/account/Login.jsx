import PasswordInput from "../../components/PasswordInput.jsx";
import { useState } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { Page, Card, Field } from "../../components/ui.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { userApi } from "../../auth/api.js";

export default function Login() {
  const { login } = useAuth(), nav = useNavigate(), loc = useLocation();
  const [f, setF] = useState({ identifier: "", password: "" }), [err, setErr] = useState(null), [busy, setBusy] = useState(false);
  const [appeal, setAppeal] = useState(null), [msg, setMsg] = useState("");
  const go = async (e) => {
    e.preventDefault(); setBusy(true); setErr(null);
    try { await login(f.identifier, f.password); nav(loc.state?.from || "/account"); }
    catch (x) { setErr(x); } finally { setBusy(false); }
  };
  const sendAppeal = async () => {
    try { await userApi.post("/auth/appeal", { ...f, message: appeal }); setMsg("Appeal submitted. An administrator will review it."); setAppeal(null); }
    catch (x) { setMsg(x.message); }
  };
  return (
    <Page eyebrow="ACCOUNT" title="Sign in" sub="One account for every role you serve in Healthcare Connect.">
      <Card>
        <form className="formcol" onSubmit={go}>
          <Field label="Mobile number or email"><input value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} autoComplete="username" required /></Field>
          <Field label="Password"><PasswordInput value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} autoComplete="current-password" required /></Field>
          {err && <p className="errmsg" role="alert">{err.message}</p>}
          {err?.code === "ACCOUNT_RESTRICTED" && !appeal && <button type="button" className="btn ghost sm" onClick={() => setAppeal("")}>Appeal this decision</button>}
          {appeal !== null && <><textarea rows={4} placeholder="Explain why this decision should be reviewed (min 10 characters)" value={appeal} onChange={(e) => setAppeal(e.target.value)} /><button type="button" className="btn sm" onClick={sendAppeal}>Send appeal</button></>}
          {msg && <p className="okmsg">{msg}</p>}
          <button className="btn" disabled={busy}>{busy ? "Signing in…" : "Sign in"}</button>
          <div className="row"><Link to="/forgot-password">Forgot password?</Link><span>·</span><Link to="/register">Create an account</Link></div>
        </form>
      </Card>
    </Page>
  );
}
