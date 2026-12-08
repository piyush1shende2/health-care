import { useEffect, useState } from "react";
import { userApi, tone, label } from "../../auth/api.js";
import { Badge, Field, Card } from "../../components/ui.jsx";
import { useToast } from "../../components/Toast.jsx";
import PhoneInput from "../../components/PhoneInput.jsx";

// Each item has a Verify button on the right. Clicking it generates a code (shown as a notification at the top-right in
// development) and reveals a box to enter it. Codes last 10 minutes.
export default function VerifyPanel({ onChange }) {
  const toast = useToast();
  const [st, setSt] = useState(null), [mobile, setMobile] = useState(""), [email, setEmail] = useState(""), [aad, setAad] = useState("");
  const [open, setOpen] = useState({}), [code, setCode] = useState({}), [msg, setMsg] = useState({}), [busy, setBusy] = useState("");
  const load = async () => { const s = await userApi.get("/verification/status"); setSt(s); setMobile((m) => m || s.mobile.value || ""); setEmail((m) => m || s.email.value || ""); onChange?.(); };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const say = (k, ok, t) => setMsg((m) => ({ ...m, [k]: { ok, t } }));
  const start = async (k, send, title) => {
    setBusy(k); say(k, true, "");
    try {
      const r = await send();
      setOpen((o) => ({ ...o, [k]: true })); setCode((c) => ({ ...c, [k]: "" }));
      if (r.dev_only?.otp) toast(title, <>{r.dev_only.otp}<small>Development notification. Valid for 10 minutes.</small></>);
      else say(k, true, "Code sent. It is valid for 10 minutes.");
    } catch (e) { say(k, false, e.message); } finally { setBusy(""); }
  };
  const confirm = async (k, fn) => {
    setBusy(k); try { await fn(); setOpen((o) => ({ ...o, [k]: false })); say(k, true, "Verified"); await load(); } catch (e) { say(k, false, e.message); } finally { setBusy(""); }
  };
  const Msg = ({ k }) => msg[k]?.t ? <p className={msg[k].ok ? "okmsg" : "errmsg"} role="status">{msg[k].t}</p> : null;
  const CodeBox = ({ k, onConfirm }) => open[k] ? (
    <div className="vcode">
      <input value={code[k] || ""} onChange={(e) => setCode((c) => ({ ...c, [k]: e.target.value }))} inputMode="numeric" maxLength={6} placeholder="Enter 6-digit code" aria-label="6-digit code" />
      <button className="btn sm" disabled={busy === k || (code[k] || "").length !== 6} onClick={() => confirm(k, () => onConfirm(code[k]))}>Confirm</button>
    </div>
  ) : null;

  if (!st) return <p className="empty">Loading…</p>;
  const mobVerified = st.mobile.status === "VERIFIED" && mobile === st.mobile.value;
  const emVerified = st.email.status === "VERIFIED" && email === st.email.value;
  const idDone = st.identity.simulated_otp_confirmed;
  return (
    <div className="g2">
      <Card title="Mobile number" right={<Badge tone={tone(st.mobile.status)}>{label(st.mobile.status)}</Badge>}>
        <div className="vrow">
          <Field label="Mobile number"><PhoneInput key={st.mobile.value || "new"} value={mobile} onChange={setMobile} /></Field>
          <button className="btn" disabled={busy === "m" || !mobile || mobVerified} onClick={() => start("m", () => userApi.post("/verification/mobile/send-otp", { mobile }), "Mobile OTP")}>{mobVerified ? "Verified ✓" : "Verify"}</button>
        </div>
        <CodeBox k="m" onConfirm={(otp) => userApi.post("/verification/mobile/verify-otp", { mobile, otp })} /><Msg k="m" />
      </Card>
      <Card title="Email" right={<Badge tone={tone(st.email.status)}>{label(st.email.status)}</Badge>}>
        <div className="vrow">
          <Field label="Email address"><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} /></Field>
          <button className="btn" disabled={busy === "e" || !email || emVerified} onClick={() => start("e", () => userApi.post("/verification/email/send", { email }), "Email OTP")}>{emVerified ? "Verified ✓" : "Verify"}</button>
        </div>
        <CodeBox k="e" onConfirm={(otp) => userApi.post("/verification/email/verify-otp", { otp })} /><Msg k="e" />
      </Card>
      <Card title="Aadhaar (optional)" right={<Badge tone={tone(st.identity.status)}>{label(st.identity.status)}</Badge>}>
        <div className="vrow">
          <Field label={st.identity.masked ? `Saved: ${st.identity.masked}` : "Aadhaar number (12 digits)"}>
            <input value={aad} onChange={(e) => setAad(e.target.value)} inputMode="numeric" autoComplete="off" placeholder={st.identity.masked ? "Enter a new number to replace" : "0000 0000 0000"} />
          </Field>
          <button className="btn" disabled={busy === "a" || (!aad && !st.identity.masked) || (idDone && !aad)}
            onClick={() => start("a", async () => { if (aad) { await userApi.post("/verification/identity/submit", { aadhaar: aad }); setAad(""); await load(); } return userApi.post("/verification/identity/send-otp"); }, "Aadhaar simulation OTP")}>{idDone && !aad ? "Confirmed ✓" : "Verify"}</button>
        </div>
        <CodeBox k="a" onConfirm={(otp) => userApi.post("/verification/identity/verify-otp", { otp })} /><Msg k="a" />
        {st.identity.notice && <p className="simnote">{st.identity.notice}</p>}
        <p className="sub" style={{ fontSize: 12 }}>Simulation only: the code checks the 12-digit format. It is not Aadhaar authentication and does not prove the number is genuine or yours.</p>
        {st.identity.masked && <button className="btn ghost sm" onClick={async () => { await userApi.post("/verification/identity/remove"); setMsg((m) => ({ ...m, a: null })); load(); }}>Remove saved number</button>}
      </Card>
    </div>
  );
}
