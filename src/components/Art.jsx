// Procedural artwork used for the bubbles and full-screen covers (no photos needed).
const line = (k, d, o = 0.5) => <path key={k} d={d} fill="none" stroke="#fff" strokeOpacity={o} strokeWidth=".7" />;

const MOTIFS = {
  rings: () => [0, 1, 2, 3, 4, 5, 6].map((i) => <circle key={i} cx="68" cy="34" r={8 + i * 9} fill="none" stroke="#fff" strokeOpacity=".4" strokeWidth=".6" />),
  dots: () => Array.from({ length: 100 }).map((_, i) => (
    <circle key={i} cx={5 + (i % 10) * 10} cy={5 + Math.floor(i / 10) * 10} r={0.9 + ((i * 7) % 5) * 0.3} fill="#fff" fillOpacity=".55" />
  )),
  waves: () => [0, 1, 2, 3, 4, 5].map((i) => line(i, `M0 ${24 + i * 12} Q 25 ${10 + i * 12} 50 ${24 + i * 12} T 100 ${24 + i * 12}`)),
  grid: () => [...Array(9)].flatMap((_, i) => [line("v" + i, `M${10 + i * 10} 0V100`, 0.3), line("h" + i, `M0 ${10 + i * 10}H100`, 0.3)]),
  stripes: () => [...Array(12)].map((_, i) => line(i, `M${-20 + i * 14} 100L${40 + i * 14} 0`, 0.4)),
};

export default function Art({ m, className = "" }) {
  const id = `g-${m.id}`;
  return (
    <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" className={`art ${className}`} aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor={m.c1} /><stop offset="1" stopColor={m.c2} />
        </linearGradient>
      </defs>
      <rect width="100" height="100" fill={`url(#${id})`} />
      {MOTIFS[m.motif]()}
      <circle cx="28" cy="74" r="20" fill="#000" fillOpacity=".07" />
    </svg>
  );
}
