import { useEffect, useRef, useState } from "react";
import { COUNTRIES, splitPhone } from "../data/countries.js";

// Two modes:
//  1) `dial` given (registration form): the country is chosen once in the "Country" dropdown, so this only shows that
//     dial code as a fixed prefix next to the number box. No second country list.
//  2) no `dial` (dashboard/verify panel): country-code dropdown + number box, as before.
// Calls onChange with the full international number, e.g. "+919876543210".
export default function PhoneInput({ value = "", onChange, disabled, dial: fixedDial }) {
  const init = splitPhone(value);
  const [iso, setIso] = useState(() => (COUNTRIES.find((c) => c.dial === init.code && c.iso === "IN") || COUNTRIES.find((c) => c.dial === init.code))?.iso || "IN");
  const [num, setNum] = useState(init.number);
  const dial = fixedDial || COUNTRIES.find((c) => c.iso === iso).dial;
  const emit = (d, n) => { const digits = n.replace(/\D/g, "").replace(/^0+/, ""); onChange(digits ? d + digits : ""); };

  // When the Country dropdown changes the dial code, re-emit the same number with the new code.
  const first = useRef(true);
  useEffect(() => {
    if (!fixedDial) return;
    if (first.current) { first.current = false; return; }
    emit(fixedDial, num);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fixedDial]);

  const numberBox = (
    <input aria-label="Mobile number" inputMode="tel" disabled={disabled} value={num} placeholder="98765 43210"
      onChange={(e) => { setNum(e.target.value); emit(dial, e.target.value); }} />
  );
  if (fixedDial) {
    return (
      <span style={{ display: "grid", gridTemplateColumns: "auto 1fr", gap: 8, alignItems: "stretch" }}>
        <span aria-label="Country code" style={{ display: "inline-flex", alignItems: "center", padding: "0 14px", borderRadius: 12, border: "1px solid var(--line, rgba(255,255,255,.18))", fontWeight: 600, whiteSpace: "nowrap" }}>{dial}</span>
        {numberBox}
      </span>
    );
  }
  return (
    <span style={{ display: "grid", gridTemplateColumns: "minmax(110px, 170px) 1fr", gap: 8 }}>
      <select aria-label="Country code" disabled={disabled} value={iso} onChange={(e) => { setIso(e.target.value); emit(COUNTRIES.find((c) => c.iso === e.target.value).dial, num); }}>
        {COUNTRIES.map((c) => <option key={c.iso} value={c.iso}>{c.iso} {c.dial} · {c.name}</option>)}
      </select>
      {numberBox}
    </span>
  );
}