// Floating bottom control bar: menu, label, scrub slider, readout.
export default function Dock({ label, value, max, onChange, onMenu }) {
  return (
    <div className="dock">
      <button className="dbtn" onClick={onMenu} aria-label="Open menu"><i /><i /></button>
      <span className="dlabel">{label}</span>
      <input className="scrub" type="range" min="0" max={max} value={value}
        onChange={(e) => onChange(Number(e.target.value))} aria-label="Scrub through modules" />
      <span className="dval">{String(value + 1).padStart(2, "0")}/{String(max + 1).padStart(2, "0")}</span>
    </div>
  );
}
