import { NavLink, Link, Outlet } from "react-router-dom";
import EmergencyFab from "./EmergencyFab.jsx";
import { useAuth } from "../auth/AuthContext.jsx";
import useOnline from "../hooks/useOnline.js";

const MAIN = [
  ["/", "Home"], ["/find", "Find Healthcare"], ["/emergency", "Emergency"],
  ["/fitness", "Fitness"], ["/donation", "Organ Donation"], ["/funeral", "Funeral & Memorial"],
];
const MORE = [
  ["/rural", "Rural Access"], ["/documents", "Documents"], ["/marketplace", "Marketplace"],
  ["/blood", "Blood Donors"], ["/community", "Community"], ["/careers", "Education & Careers"],
  ["/business", "Business Network"], ["/network", "Healthcare Network"],
  ["/records", "Medical Records"], ["/ambulance", "Ambulance Desk"],
];

export default function Layout() {
  const online = useOnline();
  const { user } = useAuth();
  return (
    <>
      <div className="bg" />
      <div className="simbar">
        SIMULATION MODE · All data is sample data saved only in this browser. No real hospital, payment, SMS or emergency
        agency is connected. For a real emergency call <a href="tel:112">112</a> · <Link to="/helplines">All emergency numbers</Link>.
      </div>
      <header className="nav wrap">
        <Link to="/" className="logo"><span className="mark">+</span>Healthcare Connect</Link>
        <nav>
          {MAIN.map(([to, label]) => (
            <NavLink key={to} to={to} end={to === "/"} className={({ isActive }) => (isActive ? "on" : "")}>{label}</NavLink>
          ))}
          <details className="more">
            <summary>More ▾</summary>
            <div>{MORE.map(([to, label]) => <NavLink key={to} to={to}>{label}</NavLink>)}</div>
          </details>
        </nav>
        <Link to={user ? "/account" : "/login"} className="sosnav" style={{ background: "#fff", color: "var(--navy)" }}>{user ? "My account" : "Sign in"}</Link>
        <Link to="/helplines" className="sosnav">☎ Emergency numbers</Link>
        <span className={`netdot ${online ? "ok" : ""}`} title={online ? "Online" : "Offline"}>{online ? "Online" : "Offline"}</span>
      </header>
      <main><Outlet /></main>
      <EmergencyFab />
      <footer className="wrap foot">
        Healthcare Connect · Phase 1 simulation · Government documents are issued only by authorised authorities.
      </footer>
    </>
  );
}
