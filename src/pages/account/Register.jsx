import PasswordInput from "../../components/PasswordInput.jsx";
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Page, Card, Field, Stepper } from "../../components/ui.jsx";
import { useAuth } from "../../auth/AuthContext.jsx";
import { userApi } from "../../auth/api.js";
import RolePicker from "../../auth/RolePicker.jsx";
import ProfileForm from "../../auth/ProfileForm.jsx";
import OtpField from "../../components/OtpField.jsx";
import PhoneInput from "../../components/PhoneInput.jsx";
import { COUNTRIES } from "../../data/countries.js";
import LocationFields, { CountrySelect, EMPTY_LOCATION } from "../../components/LocationFields.jsx";

const STEPS = ["Account & verify", "Roles", "Role details", "Finish"];
const LANGS = ["English", "Hindi", "Marathi", "Gujarati", "Bengali", "Tamil", "Telugu", "Kannada", "Malayalam", "Punjabi", "Urdu", "Other"];

export default function Register() {
  const { user, register } = useAuth(), nav = useNavigate();
  const [step, setStep] = useState(user ? 1 : 0), [err, setErr] = useState(""), [busy, setBusy] = useState(false);
  const [f, setF] = useState({ full_name: "", mobile: "", email: "", aadhaar: "", password: "", confirm_password: "", dob: "", preferred_language: "English", consent_privacy: false });
  const [loc, setLoc] = useState(EMPTY_LOCATION), [proofs, setProofs] = useState({});
  const setProof = (k) => (p) => setProofs((o) => (o[k] === p ? o : { ...o, [k]: p }));
  const dial = COUNTRIES.find((c) => c.name === loc.country)?.dial || "+91";
  const aadhaarDigits = f.aadhaar.replace(/\D/g, "");
  const [picked, setPicked] = useState([]), [profiles, setProfiles] = useState([]);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value });

  const create = async (e) => {
    e.preventDefault(); setBusy(true); setErr("");
    try {
      const all = { ...f, ...loc, aadhaar: aadhaarDigits || undefined, mobile_proof: proofs.mobile || undefined, email_proof: proofs.email || undefined, aadhaar_proof: proofs.aadhaar || undefined };
      await register(Object.fromEntries(Object.entries(all).map(([k, v]) => [k, v === "" || (typeof v === "string" && v.trim() === "") ? undefined : v])));
      setStep(1);
    }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const saveRoles = async () => {
    setBusy(true); setErr("");
    try { const r = await userApi.post("/users/me/roles", { role_ids: picked }); setProfiles(r.profiles); setStep(2); }
    catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const refreshProfiles = async () => setProfiles((await userApi.get("/users/me/profiles")).profiles.filter((p) => profiles.some((q) => q.id === p.id)));

  return (
    <Page eyebrow="ACCOUNT" title="Create your Healthcare Connect account" sub="One account, many roles. Only the account details are required now; role details can be finished later.">
      <Stepper steps={STEPS} current={step} />
      {step === 0 && (
        <Card title="Step 1 · Your details and verification">
          <form className="g2" onSubmit={create}>
            <Field label="Full legal name *"><input value={f.full_name} onChange={set("full_name")} required minLength={2} /></Field>
            <Field label="Date of birth"><input type="date" value={f.dob} onChange={set("dob")} /></Field>
            <div style={{ gridColumn: "1 / -1", maxWidth: 360 }}><CountrySelect value={loc} onChange={setLoc} /></div>
            <OtpField kind="MOBILE" value={f.mobile.replace(/\D/g, "").length >= 7 ? f.mobile : ""} onProof={setProof("mobile")}>
              <Field label="Mobile number"><PhoneInput dial={dial} value={f.mobile} onChange={(v) => setF((o) => ({ ...o, mobile: v }))} /></Field>
            </OtpField>
            <OtpField kind="EMAIL" value={/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim()) ? f.email.trim().toLowerCase() : ""} onProof={setProof("email")}>
              <Field label="Email address"><input type="email" value={f.email} onChange={set("email")} autoComplete="email" /></Field>
            </OtpField>
            <OtpField kind="AADHAAR" value={aadhaarDigits.length === 12 ? aadhaarDigits : ""} onProof={setProof("aadhaar")}>
              <Field label="Aadhaar number (optional, 12 digits)"><input value={f.aadhaar} onChange={set("aadhaar")} inputMode="numeric" autoComplete="off" placeholder="0000 0000 0000" /></Field>
            </OtpField>
            <p className="sub" style={{ gridColumn: "1 / -1", fontSize: 12, margin: 0 }}>Aadhaar is optional and this is a simulation: the code only checks the 12-digit format. It does not prove the number is genuine or yours.</p>
            <Field label="Password *"><PasswordInput value={f.password} onChange={set("password")} autoComplete="new-password" required /></Field>
            <Field label="Confirm password *"><PasswordInput value={f.confirm_password} onChange={set("confirm_password")} autoComplete="new-password" required /></Field>
            <Field label="Preferred language"><select value={f.preferred_language} onChange={set("preferred_language")}>{LANGS.map((l) => <option key={l}>{l}</option>)}</select></Field>
            <LocationFields value={loc} onChange={setLoc} hideCountry />
            <div style={{ gridColumn: "1 / -1" }}>
              <label className="row"><input type="checkbox" checked={f.consent_privacy} onChange={set("consent_privacy")} style={{ width: 20, height: 20 }} /><span>I agree to the privacy terms. *</span></label>
              <p className="sub" style={{ fontSize: 12 }}>Provide a mobile number or an email (or both). Use the Verify buttons above to confirm your mobile, email or Aadhaar now, or skip and verify later from your dashboard. Password: 10+ characters with upper and lower case, a digit and a symbol.</p>
              {err && <p className="errmsg" role="alert">{err}</p>}
              <button className="btn" disabled={busy}>{busy ? "Creating…" : "Create account"}</button> <Link to="/login">Already registered?</Link>
            </div>
          </form>
        </Card>
      )}
      {step === 1 && (
        <Card title="Which roles would you like to serve in Healthcare Connect?">
          <RolePicker selected={picked} onChange={setPicked} />
          {err && <p className="errmsg">{err}</p>}
          <div className="row" style={{ marginTop: 16 }}>
            <button className="btn" disabled={!picked.length || busy} onClick={saveRoles}>Continue with {picked.length || "…"} role{picked.length === 1 ? "" : "s"}</button>
            <button className="btn ghost" onClick={() => nav("/account")}>Skip for now</button>
          </div>
        </Card>
      )}
      {step === 2 && (
        <Card title="Role details">
          <p className="sub">Each role asks only for what it needs. Professional roles stay restricted until an administrator approves them.</p>
          {profiles.map((p) => <ProfileForm key={p.id} profile={p} onChanged={refreshProfiles} />)}
          <div className="row" style={{ marginTop: 16 }}><button className="btn" onClick={() => setStep(3)}>Continue</button></div>
        </Card>
      )}
      {step === 3 && (
        <Card title="You're registered">
          <p><b>Account ID: {user?.account_no}</b></p>
          <ul>{profiles.map((p) => <li key={p.id}>{p.role.name} – {p.status.replace(/_/g, " ").toLowerCase()}</li>)}</ul>
          <button className="btn" onClick={() => nav("/account")}>Go to my dashboard</button>
        </Card>
      )}
    </Page>
  );
}