import { COUNTRIES } from "../data/countries.js";
import { INDIA, INDIA_STATES, LOCALITIES } from "../data/india.js";
import { Field } from "./ui.jsx";

const OTHER = "__other__";
// Dropdown of known values with an "Other" escape that turns into a text box.
function ListOrText({ label, options, value, onChange, placeholder }) {
  const inList = options.includes(value);
  const typing = value !== "" && !inList;
  return (
    <Field label={label}>
      <select value={typing ? OTHER : value} onChange={(e) => onChange(e.target.value === OTHER ? " " : e.target.value)}>
        <option value="">Select…</option>{options.map((o) => <option key={o}>{o}</option>)}<option value={OTHER}>Other (type it)</option>
      </select>
      {typing && <input style={{ marginTop: 6 }} value={value.trim() === "" ? "" : value} placeholder={placeholder || "Type here"} onChange={(e) => onChange(e.target.value || " ")} />}
    </Field>
  );
}

// The one and only Country dropdown. Changing it clears the dependent state/district/city.
export function CountrySelect({ value: v, onChange }) {
  return (
    <Field label="Country">
      <select value={v.country} onChange={(e) => onChange({ ...v, country: e.target.value, state: "", district: "", city_village: "" })}>
        <option value="">Select…</option>{COUNTRIES.map((c) => <option key={c.iso}>{c.name}</option>)}
      </select>
    </Field>
  );
}

// value: { country, state, district, city_village, locality, pincode, address_line, latitude, longitude }
export default function LocationFields({ value: v, onChange, hideCountry = false }) {
  const set = (patch) => onChange({ ...v, ...patch });
  const india = v.country === "India";
  const districts = india && INDIA[v.state] ? INDIA[v.state] : null;
  const places = LOCALITIES[`${v.state}|${v.district}`];
  const lat = parseFloat(v.latitude), lon = parseFloat(v.longitude), hasPin = Number.isFinite(lat) && Number.isFinite(lon);
  const gps = () => navigator.geolocation
    ? navigator.geolocation.getCurrentPosition((p) => set({ latitude: p.coords.latitude.toFixed(6), longitude: p.coords.longitude.toFixed(6) }), (e) => alert("Could not get your location: " + e.message), { timeout: 10000 })
    : alert("This browser cannot share location.");
  return (
    <div className="g2" style={{ gridColumn: "1 / -1" }}>
      {!hideCountry && <CountrySelect value={v} onChange={onChange} />}
      {india ? <ListOrText label="State / Union Territory" options={INDIA_STATES} value={v.state} onChange={(x) => set({ state: x, district: "", city_village: "" })} />
        : <Field label="State / region"><input value={v.state} onChange={(e) => set({ state: e.target.value })} /></Field>}
      {districts ? <ListOrText label="District" options={districts} value={v.district} onChange={(x) => set({ district: x, city_village: "" })} />
        : <Field label="District / county"><input value={v.district} onChange={(e) => set({ district: e.target.value })} /></Field>}
      {places ? <ListOrText label="City / town / taluka" options={places} value={v.city_village} onChange={(x) => set({ city_village: x })} />
        : <Field label="City, town or village"><input value={v.city_village} onChange={(e) => set({ city_village: e.target.value })} /></Field>}
      <Field label="Locality / sub-locality / ward (optional)"><input value={v.locality} onChange={(e) => set({ locality: e.target.value })} placeholder="e.g. Dharampeth, Ward 12" /></Field>
      <Field label="PIN / postal code"><input value={v.pincode} onChange={(e) => set({ pincode: e.target.value })} inputMode="text" maxLength={12} /></Field>
      <div style={{ gridColumn: "1 / -1" }}><Field label="Home address (type your own)"><textarea rows={2} maxLength={300} value={v.address_line} onChange={(e) => set({ address_line: e.target.value })} placeholder="House / flat no., street, landmark" /></Field></div>
      <div style={{ gridColumn: "1 / -1" }}>
        <b style={{ fontSize: 13 }}>Map location (optional)</b>
        <div className="row" style={{ marginTop: 6 }}>
          <input style={{ maxWidth: 170 }} aria-label="Latitude" placeholder="Latitude, e.g. 21.1458" value={v.latitude} onChange={(e) => set({ latitude: e.target.value })} />
          <input style={{ maxWidth: 170 }} aria-label="Longitude" placeholder="Longitude, e.g. 79.0882" value={v.longitude} onChange={(e) => set({ longitude: e.target.value })} />
          <button type="button" className="btn ghost sm" onClick={gps}>📍 Use my current location</button>
          {(v.latitude || v.longitude) && <button type="button" className="btn ghost sm" onClick={() => set({ latitude: "", longitude: "" })}>Clear</button>}
        </div>
        {hasPin && <>
          <iframe title="Map preview" style={{ width: "100%", height: 220, border: 0, borderRadius: 12, marginTop: 8 }} loading="lazy"
            src={`https://www.openstreetmap.org/export/embed.html?bbox=${lon - 0.01}%2C${lat - 0.01}%2C${lon + 0.01}%2C${lat + 0.01}&layer=mapnik&marker=${lat}%2C${lon}`} />
          <a href={`https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`} target="_blank" rel="noreferrer">Open larger map</a>
        </>}
        <p className="sub" style={{ fontSize: 12 }}>To find coordinates: open a map, right-click your home, and copy the two numbers. Your location is stored with your account only and never shown to other users.</p>
      </div>
    </div>
  );
}
export const EMPTY_LOCATION = { country: "India", state: "", district: "", city_village: "", locality: "", pincode: "", address_line: "", latitude: "", longitude: "" };