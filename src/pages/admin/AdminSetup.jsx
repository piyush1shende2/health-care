import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Page, Card, Field } from "../../components/ui.jsx";
import { adminApi } from "../../auth/api.js";
import PasswordInput from "../../components/PasswordInput.jsx";
import OtpField from "../../components/OtpField.jsx";
import PhoneInput from "../../components/PhoneInput.jsx";
import { COUNTRIES } from "../../data/countries.js";
import LocationFields, { CountrySelect, EMPTY_LOCATION } from "../../components/LocationFields.jsx";

const LANGS = ["English", "Hindi", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Urdu", "Other"];

// One-time page: creates THE administrator account (only one can ever exist). Same form as user registration,
// plus a setup key that only the person running the server knows. Once an admin exists this page closes itself.
export default function AdminSetup() {
  const [open, setOpen] = useState(null), [err, setErr] = useState(""), [busy, setBusy] = useState(false), [done, setDone] = useState(null);
  const [f, setF] = useState({ setup_key: "", full_name: "", mobile: "", email: "", password: "", confirm_password: "", dob: "", preferred_language: "English", consent_privacy: false });
  const [loc, setLoc] = useState(EMPTY_LOCATION), [proofs, setProofs] = useState({});
  const setProof = (k) => (p) => setProofs((o) => (o[k] === p ? o : { ...o, [k]: p }));
  const dial = COUNTRIES.find((c) => c.name === loc.country)?.dial || "+91";
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  useEffect(() => { adminApi.get("/admin/setup/status").then((r) => setOpen(r.open)).catch(() => setOpen(false)); }, []);

  const create = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const all = { ...f, ...loc, mobile_proof: proofs.mobile || undefined, email_proof: proofs.email || undefined };
      setDone(await adminApi.post("/admin/setup", Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v === "" || (typeof v === "string" && v.trim() === "") ? undefined : v]))));
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };

  if (open === null) return <Page eyebrow="ADMINISTRATOR" title="Administrator setup"><p>Loading…</p></Page>;
  if (done) return (
    <Page eyebrow="ADMINISTRATOR" title="Administrator account created">
      <Card title="You're set up">
        <p><b>Admin ID: {done.admin_code}</b></p><p>{done.message}</p>
        <Link className="btn" to="/admin/login">Go to administrator sign-in</Link>
      </Card>
    </Page>
  );
  if (!open) return (
    <Page eyebrow="ADMINISTRATOR" title="Administrator setup is closed">
      <Card title="Only one administrator account is allowed">
        <p>An administrator account already exists (or setup is switched off on this server), so no other administrator can be created.</p>
        <Link className="btn" to="/admin/login">Administrator sign-in</Link>
      </Card>
    </Page>
  );
  return (
    <Page eyebrow="ADMINISTRATOR" title="Create the administrator account" sub="This can be done only once. The system allows exactly one administrator.">
      <Card title="Administrator details and verification">
        <form className="g2" onSubmit={create}>
          <div style={{ gridColumn: "1 / -1", maxWidth: 420 }}>
            <Field label="Setup key *"><PasswordInput value={f.setup_key} onChange={set("setup_key")} autoComplete="off" required /></Field>
            <p className="sub" style={{ fontSize: 12, margin: "4px 0 0" }}>Shown in the server console (or logs) when the server starts, or the value of ADMIN_SETUP_KEY.</p>
          </div>
          <Field label="Full legal name *"><input value={f.full_name} onChange={set("full_name")} required minLength={2} /></Field>
          <Field label="Date of birth"><input type="date" value={f.dob} onChange={set("dob")} /></Field>
          <div style={{ gridColumn: "1 / -1", maxWidth: 360 }}><CountrySelect value={loc} onChange={setLoc} /></div>
          <OtpField kind="MOBILE" value={f.mobile.replace(/\D/g, "").length >= 7 ? f.mobile : ""} onProof={setProof("mobile")}>
            <Field label="Mobile number (optional)"><PhoneInput dial={dial} value={f.mobile} onChange={(v) => setF((o) => ({ ...o, mobile: v }))} /></Field>
          </OtpField>
          <OtpField kind="EMAIL" value={/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()) ? f.email.trim().toLowerCase() : ""} onProof={setProof("email")}>
            <Field label="Administrator email * (used to sign in; must be verified)"><input type="email" value={f.email} onChange={set("email")} autoComplete="email" required /></Field>
          </OtpField>
          <Field label="Password *"><PasswordInput value={f.password} onChange={set("password")} autoComplete="new-password" required /></Field>
          <Field label="Confirm password *"><PasswordInput value={f.confirm_password} onChange={set("confirm_password")} autoComplete="new-password" required /></Field>
          <Field label="Preferred language"><select value={f.preferred_language} onChange={set("preferred_language")}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></Field>
          <LocationFields value={loc} onChange={setLoc} hideCountry />
          <div style={{ gridColumn: "1 / -1" }}>
            <label className="row"><input type="checkbox" checked={f.consent_privacy} onChange={set("consent_privacy")} style={{ width: 20, height: 20 }} /><span>I agree to the privacy terms. *</span></label>
            <p className="sub" style={{ fontSize: 12 }}>The email must be verified with the Verify button above. Password: 10+ characters with upper and lower case, a digit and a symbol.</p>
            {err && <p className="errmsg" role="alert">{err}</p>}
            <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create administrator account"}</button> <Link to="/admin/login">Already created? Sign in</Link>
          </div>
        </form>
      </Card>
    </Page>
  );
}