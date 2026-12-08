import PasswordInput from "../../components/PasswordInput.jsx";
import { useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Page, Card, Field } from "../../components/ui.jsx";
import { userApi } from "../../auth/api.js";

export function ForgotPassword() {
  const [identifier, setI] = useState(""), [res, setRes] = useState(null), [err, setErr] = useState("");
  const send = async (e) => { e.preventDefault(); setErr(""); try { setRes(await userApi.post("/auth/forgot-password", { identifier })); } catch (x) { setErr(x.message); } };
  return (
    <Page eyebrow="ACCOUNT" title="Forgot password" sub="We can only send a code or link to a mobile number or email you have already verified.">
      <Card>
        <form className="formcol" onSubmit={send}>
          <Field label="Registered mobile or email"><input value={identifier} onChange={(e) => setI(e.target.value)} required /></Field>
          <button className="btn">Send reset code or link</button>
          {err && <p className="errmsg">{err}</p>}
          {res && <p className="okmsg">{res.message}</p>}
          {res?.dev_only && <p className="simnote">DEVELOPMENT ONLY – code/token: <code>{res.dev_only.code_or_token}</code></p>}
          <Link to="/reset-password">I have a code or link</Link>
        </form>
      </Card>
    </Page>
  );
}

export function ResetPassword() {
  const [sp] = useSearchParams();
  const [f, setF] = useState({ identifier: "", token: sp.get("token") || "", new_password: "", confirm_password: "" });
  const [err, setErr] = useState(""), [done, setDone] = useState(false);
  const fromLink = !!sp.get("token");
  const go = async (e) => {
    e.preventDefault(); setErr("");
    try { await userApi.post("/auth/reset-password", { ...f, identifier: fromLink ? undefined : f.identifier || undefined }); setDone(true); } catch (x) { setErr(x.message); }
  };
  if (done) return <Page eyebrow="ACCOUNT" title="Password updated"><Card><p>Your password was changed and all devices were signed out.</p><Link className="btn" to="/login">Sign in</Link></Card></Page>;
  return (
    <Page eyebrow="ACCOUNT" title="Set a new password">
      <Card>
        <form className="formcol" onSubmit={go}>
          {!fromLink && <Field label="Mobile number (when you received an SMS code)"><input value={f.identifier} onChange={(e) => setF({ ...f, identifier: e.target.value })} /></Field>}
          {!fromLink && <Field label="Code"><input value={f.token} onChange={(e) => setF({ ...f, token: e.target.value })} required /></Field>}
          <Field label="New password"><PasswordInput value={f.new_password} onChange={(e) => setF({ ...f, new_password: e.target.value })} autoComplete="new-password" required /></Field>
          <Field label="Confirm new password"><PasswordInput value={f.confirm_password} onChange={(e) => setF({ ...f, confirm_password: e.target.value })} autoComplete="new-password" required /></Field>
          <p className="sub" style={{ fontSize: 12 }}>At least 10 characters with upper and lower case, a digit and a symbol.</p>
          {err && <p className="errmsg" role="alert">{err}</p>}
          <button className="btn">Update password</button>
        </form>
      </Card>
    </Page>
  );
}

export function VerifyEmail() {
  const [sp] = useSearchParams(); const [state, setState] = useState("idle"), [err, setErr] = useState("");
  const go = async () => { setState("busy"); try { await userApi.post("/verification/email/verify", { token: sp.get("token") }); setState("ok"); } catch (x) { setErr(x.message); setState("err"); } };
  return (
    <Page eyebrow="ACCOUNT" title="Verify your email">
      <Card>
        {state === "ok" ? <p className="okmsg">Email verified. You can close this page or <Link to="/account">go to your dashboard</Link>.</p>
          : <><button className="btn" onClick={go} disabled={state === "busy" || !sp.get("token")}>Confirm my email</button>{state === "err" && <p className="errmsg">{err}</p>}</>}
      </Card>
    </Page>
  );
}
