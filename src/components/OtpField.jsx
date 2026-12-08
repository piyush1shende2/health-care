import { useEffect, useState } from "react";
import { userApi } from "../auth/api.js";
import { useToast } from "./Toast.jsx";

// Wraps any input with a Verify button on the right. Verify sends a code (shown as a notification at the top-right in
// development) and reveals a box to type it. On success it hands a proof token to the parent, which registration submits.
// `value` is the normalised thing being verified; changing it cancels an earlier verification.
export default function OtpField({ kind, value, onProof, children }) {
  const toast = useToast();
  const [open, setOpen] = useState(false), [code, setCode] = useState(""), [done, setDone] = useState(false), [msg, setMsg] = useState(null), [busy, setBusy] = useState(false);
  useEffect(() => { setOpen(false); setDone(false); setCode(""); setMsg(null); onProof(null); /* eslint-disable-next-line */ }, [value]);
  const title = { MOBILE: "Mobile OTP", EMAIL: "Email OTP", AADHAAR: "Aadhaar simulation OTP" }[kind];
  const explain = (e) => e.status === 404
    ? "The server is out of date or not running. Stop it (Ctrl+C) and run `npm run server` again from the project folder, then retry."
    : e.message;
  const send = async () => {
    setBusy(true); setMsg(null);
    try {
      const r = await userApi.post("/auth/pre-verify/send", { kind, value });
      setOpen(true); setCode("");
      if (r.dev_only?.otp) toast(title, <>{r.dev_only.otp}<small>Development notification. Valid for 10 minutes.</small></>);
      else setMsg({ ok: true, t: "Code sent. It is valid for 10 minutes." });
    } catch (e) { setMsg({ ok: false, t: explain(e) }); } finally { setBusy(false); }
  };
  const confirm = async () => {
    setBusy(true); setMsg(null);
    try { const r = await userApi.post("/auth/pre-verify/confirm", { kind, value, otp: code }); setDone(true); setOpen(false); onProof(r.proof); setMsg({ ok: true, t: "Verified ✓" }); }
    catch (e) { setMsg({ ok: false, t: explain(e) }); } finally { setBusy(false); }
  };
  return (
    <div style={{ gridColumn: "1 / -1" }}>
      <div className="vrow">{children}
        <button type="button" className="btn" disabled={!value || busy || done} onClick={send}>{done ? "Verified ✓" : open ? "Resend" : "Verify"}</button></div>
      {open && <div className="vcode"><input value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} inputMode="numeric" maxLength={6} placeholder="Enter 6-digit code" aria-label={`${title} code`} />
        <button type="button" className="btn sm" disabled={busy || code.length !== 6} onClick={confirm}>Confirm</button></div>}
      {msg && <p className={msg.ok ? "okmsg" : "errmsg"} role="status">{msg.t}</p>}
    </div>
  );
}