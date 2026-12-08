import { useState } from "react";
import { userApi, fileToBase64, label, tone } from "./api.js";
import { Badge, Field } from "../components/ui.jsx";

// Role-specific onboarding: fields and documents come from the role definition (so a patient is never asked for credentials).
export default function ProfileForm({ profile, onChanged }) {
  const { role } = profile;
  const [data, setData] = useState(profile.data || {});
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState(null);
  const editable = ["DRAFT", "REJECTED"].includes(profile.status) || (profile.status === "APPROVED" && !role.requires_verification);
  const set = (k, v) => setData((d) => ({ ...d, [k]: v }));
  const run = async (fn, ok) => {
    setBusy(true); setMsg(null);
    try { await fn(); setMsg({ ok: true, text: ok }); await onChanged(); }
    catch (e) {
      const x = e.extra || {};
      const more = [...(x.missing_fields || []).map((f) => "Missing: " + f), ...(x.missing_documents || []).map((d) => "Upload: " + d)];
      setMsg({ ok: false, text: [e.message, ...more].join(" · ") });
    } finally { setBusy(false); }
  };
  const save = () => run(() => userApi.patch(`/users/me/profiles/${profile.id}`, { data }), "Saved");
  const submit = () => run(async () => { await userApi.patch(`/users/me/profiles/${profile.id}`, { data }); await userApi.post(`/users/me/profiles/${profile.id}/submit`); }, role.requires_verification ? "Submitted for verification" : "Profile ready");
  const upload = (docLabel, file) => file && run(async () => {
    await userApi.post("/users/me/documents", { label: docLabel, filename: file.name, data_base64: await fileToBase64(file), assignment_id: profile.id });
  }, "Document uploaded");

  return (
    <div className="pform">
      <div className="row"><b>{role.name}</b><Badge tone={tone(profile.status)}>{label(profile.status)}</Badge>
        {role.requires_verification && <Badge tone={tone(profile.verification_status)}>Verification: {label(profile.verification_status)}</Badge>}</div>
      {profile.admin_note && <p className="simnote">Administrator note: {profile.admin_note}</p>}
      {role.onboarding_schema.length > 0 && (
        <div className="g2" style={{ marginTop: 12 }}>
          {role.onboarding_schema.map((f) => (
            <Field key={f.key} label={f.label + (f.required ? " *" : "")}>
              {f.type === "select" ? (
                <select disabled={!editable} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)}><option value="">Select…</option>{f.options.map((o) => <option key={o}>{o}</option>)}</select>
              ) : f.type === "checkbox" ? (
                <input type="checkbox" disabled={!editable} checked={!!data[f.key]} onChange={(e) => set(f.key, e.target.checked)} style={{ width: 20, height: 20 }} />
              ) : f.type === "textarea" ? (
                <textarea rows={3} disabled={!editable} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              ) : (
                <input type={f.type === "number" ? "number" : f.type === "tel" ? "tel" : "text"} disabled={!editable} value={data[f.key] ?? ""} onChange={(e) => set(f.key, e.target.value)} />
              )}
            </Field>
          ))}
        </div>
      )}
      {role.required_documents.length > 0 && (
        <div style={{ marginTop: 12 }}>
          <b style={{ fontSize: 13 }}>Required documents (PDF, JPG or PNG, up to 5 MB)</b>
          {role.required_documents.map((d) => {
            const have = profile.documents.find((x) => x.label === d);
            return (
              <div key={d} className="row" style={{ marginTop: 8 }}>
                <span style={{ minWidth: 240 }}>{d}</span>
                {have ? <Badge tone="green">Uploaded</Badge> : <Badge tone="amber">Missing</Badge>}
                {editable && <input type="file" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => upload(d, e.target.files[0])} style={{ maxWidth: 260 }} aria-label={`Upload ${d}`} />}
              </div>
            );
          })}
        </div>
      )}
      {msg && <p className={msg.ok ? "okmsg" : "errmsg"} role="status">{msg.text}</p>}
      {editable && (
        <div className="row" style={{ marginTop: 12 }}>
          <button className="btn ghost sm" disabled={busy} onClick={save}>Save draft</button>
          {["DRAFT", "REJECTED"].includes(profile.status) && <button className="btn sm" disabled={busy} onClick={submit}>{role.requires_verification ? "Submit for verification" : "Finish profile"}</button>}
        </div>
      )}
    </div>
  );
}
