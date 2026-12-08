import { Link } from "react-router-dom";

export default function Tile({ no, title, to, alert, children }) {
  return (
    <Link to={to} className={`tile ${alert ? "alert" : ""}`} aria-label={title}>
      <div className="tile-title"><b>{no}</b>{title}</div>
      {children}
    </Link>
  );
}
