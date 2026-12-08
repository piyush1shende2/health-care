import { useLocation } from "react-router-dom";
import VideoBg from "./VideoBg.jsx";
import { VIDEOS, PAGE_VIDEO } from "../data/videos.js";

// `video` overrides the clip; otherwise it is picked from the current route (see data/videos.js).
export const Page = ({ eyebrow, title, sub, video, children }) => {
  const { pathname } = useLocation();
  const slug = video || PAGE_VIDEO[pathname.replace(/\/+$/, "")];
  const clip = slug && VIDEOS[slug];
  return (
    <div className="wrap page">
      {clip ? (
        <div className={`pagehero ${clip.src ? "" : "calm"}`}>
          <VideoBg clip={clip} />
          <div className="pagehero-shade" />
          <div className="pagehead">
            {eyebrow && <div className="eyebrow">{eyebrow}</div>}
            <h1>{title}</h1>
            {sub && <p className="sub">{sub}</p>}
          </div>
        </div>
      ) : (
        <div className="pagehead">
          {eyebrow && <div className="eyebrow">{eyebrow}</div>}
          <h1>{title}</h1>
          {sub && <p className="sub">{sub}</p>}
        </div>
      )}
      {children}
    </div>
  );
};

export const Card = ({ title, right, children, className = "" }) => (
  <section className={`card ${className}`}>
    {(title || right) && (
      <div className="cardhead"><h3>{title}</h3>{right}</div>
    )}
    {children}
  </section>
);

export const Badge = ({ tone = "blue", children }) => <span className={`badge ${tone}`}>{children}</span>;
export const Field = ({ label, children }) => <label className="field"><span>{label}</span>{children}</label>;
export const Empty = ({ children }) => <p className="empty">{children}</p>;
export const Note = ({ children }) => <p className="simnote">{children}</p>;

export function Stepper({ steps, current }) {
  return (
    <ol className="stepper">
      {steps.map((s, i) => (
        <li key={s} className={i < current ? "done" : i === current ? "now" : ""}>
          <i>{i < current ? "✓" : i + 1}</i><span>{s}</span>
        </li>
      ))}
    </ol>
  );
}

export function Donut({ value = 0, label, size = 130 }) {
  const r = 50, c = 2 * Math.PI * r;
  return (
    <div className="donut" style={{ width: size, height: size }}>
      <svg viewBox="0 0 120 120" width={size} height={size}>
        <defs>
          <linearGradient id="dg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#5b7cfa" /><stop offset="1" stopColor="#f0707a" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#e6eaf8" strokeWidth="12" />
        <circle cx="60" cy="60" r={r} fill="none" stroke="url(#dg)" strokeWidth="12" strokeLinecap="round"
          strokeDasharray={`${(value / 100) * c} ${c}`} transform="rotate(-90 60 60)" />
      </svg>
      <div className="donutin"><b>{Math.round(value)}%</b><small>{label}</small></div>
    </div>
  );
}

export function Bars({ data }) {
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <div className="bars">
      {data.map((d, i) => (
        <div key={d.label} className="barcol">
          <em>{d.value}</em>
          <div className="bar" style={{
            height: `${Math.max(6, (d.value / max) * 140)}px`,
            background: `linear-gradient(180deg, hsl(${225 - i * 14} 80% 66%), hsl(${255 - i * 12} 70% 60%))`,
          }} />
          <small>{d.label}</small>
        </div>
      ))}
    </div>
  );
}

export function Scenic() {
  return (
    <svg viewBox="0 0 400 300" className="scenic" role="img" aria-label="Decorative mountain landscape">
      <defs>
        <linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#cfe0ff" /><stop offset="1" stopColor="#c9b8f5" />
        </linearGradient>
      </defs>
      <rect width="400" height="300" fill="url(#sky)" />
      <circle cx="300" cy="80" r="34" fill="#ffd9c8" opacity=".9" />
      <polygon points="0,210 80,120 150,190 230,100 330,200 400,150 400,300 0,300" fill="#8fa8ee" />
      <polygon points="0,250 90,170 170,240 260,160 400,250 400,300 0,300" fill="#6c78d6" />
      <polygon points="0,285 120,215 220,270 320,210 400,270 400,300 0,300" fill="#4b3f9e" />
    </svg>
  );
}
