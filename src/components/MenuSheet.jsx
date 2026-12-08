import { useState } from "react";
import { MODULES } from "../data/modules.js";

export default function MenuSheet({ onClose, onGo }) {
  const [sure, setSure] = useState(false);
  function reset() {
    Object.keys(localStorage).filter((k) => k.startsWith("hc:")).forEach((k) => localStorage.removeItem(k));
    window.location.assign("/");
  }
  return (
    <div className="menu" role="dialog" aria-modal="true" aria-label="Menu">
      <button className="x light" onClick={onClose} aria-label="Close menu">×</button>
      <button className="mitem" onClick={() => onGo("/")}><b>00</b><span>STREAM (HOME)</span></button>
      {MODULES.map((m, i) => (
        <button key={m.id} className="mitem" onClick={() => onGo(m.path)}>
          <b>{String(i + 1).padStart(2, "0")}</b><span>{m.title.toUpperCase()}</span>
        </button>
      ))}
      <div className="menufoot">
        <p>Simulation: sample data in this browser only. For a real emergency call 112.</p>
        {!sure ? <button className="btn ghost sm" onClick={() => setSure(true)}>Reset demo data</button>
          : <div className="row"><span>Clear everything you created?</span>
              <button className="btn sm" onClick={reset}>Yes, clear</button>
              <button className="btn ghost sm" onClick={() => setSure(false)}>Cancel</button></div>}
      </div>
    </div>
  );
}
