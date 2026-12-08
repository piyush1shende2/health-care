import { useEffect, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import { HELPLINES, callHref, pretty } from "../data/helplines.js";

const QUICK = ["112", "108", "100", "101", "102", "181", "1098", "14416"];

// Always-visible emergency button: opens a panel with the key numbers (tap to call) and a link to the full list.
export default function EmergencyFab() {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const k = (e) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  if (pathname === "/helplines") return null;
  const items = QUICK.map((id) => HELPLINES.find((h) => h.id === id)).filter(Boolean);
  return (
    <div className="fab">
      {open && (
        <div className="fabpanel" role="dialog" aria-label="Emergency numbers">
          <a className="fab112" href="tel:112">Call 112<small>National emergency · free</small></a>
          <div className="fabgrid">
            {items.filter((h) => h.id !== "112").map((h) => (
              <a key={h.id} href={callHref(h.n)}><b>{pretty(h.n)}</b><small>{h.name.replace(/ \(.*\)/, "")}</small></a>
            ))}
          </div>
          <Link to="/helplines" className="fabmore">All emergency numbers →</Link>
        </div>
      )}
      <button className="fabbtn" onClick={() => setOpen(!open)} aria-expanded={open} aria-label="Emergency numbers">
        <span aria-hidden="true">{open ? "×" : "☎"}</span> {open ? "Close" : "Emergency"}
      </button>
    </div>
  );
}
