import { Link, useParams } from "react-router-dom";

export default function ComingSoon() {
  const { module } = useParams();
  return (
    <div className="page">
      <Link to="/" className="back">← BACK</Link>
      <div className="panel" style={{ marginTop: 24 }}>
        <div className="big" style={{ fontSize: 28 }}>{module.replace(/-/g, " ").toUpperCase()}</div>
        <p className="note">This module is not built yet. It is planned in a later phase of the roadmap.</p>
      </div>
    </div>
  );
}
