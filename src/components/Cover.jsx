import { useEffect, useRef } from "react";
import Art from "./Art.jsx";
import { useScramble, useCountUp, useCycle } from "../hooks/fx.js";

// Full-screen "immersive" view that expands from the tapped bubble.
export default function Cover({ m, metric, x, y, onClose, onEnter }) {
  const title = useScramble("OPEN_" + m.title.toUpperCase().replace(/[^A-Z0-9]+/g, "_"), 900);
  const count = useCountUp(metric.v, 1100);
  const line = useCycle(m.lines, 2000);
  const shown = useScramble(line, 600);
  const btn = useRef(null);

  useEffect(() => {
    btn.current?.focus();
    const k = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  return (
    <div className="cover" role="dialog" aria-modal="true" aria-label={m.title}
      style={{ "--x": `${x}px`, "--y": `${y}px`, "--c1": m.c1, "--c2": m.c2 }}>
      <Art m={m} className="coverart" />
      <i className="blob b1" /><i className="blob b2" /><i className="grain" />
      <button className="x" onClick={onClose} aria-label="Close">×</button>
      <h2 className="ctitle">{title}</h2>
      <p className="csub">SIMULATION_MODE // {m.tag.toUpperCase()}</p>
      <div className="cbottom">
        <div className="cmetric">{typeof count === "number" ? "+" : ""}{count}</div>
        <small className="clabel">{metric.l}</small>
        <p className="cline">{shown}<span className="caret">_</span></p>
        <button ref={btn} className="btn" onClick={onEnter}>Enter module →</button>
      </div>
    </div>
  );
}
