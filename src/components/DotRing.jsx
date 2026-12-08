export default function DotRing({ percent = 0, size = 110, dots = 48 }) {
  const lit = Math.round((percent / 100) * dots);
  const r = size / 2 - 5;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true">
      {Array.from({ length: dots }).map((_, i) => {
        const a = (i / dots) * Math.PI * 2 - Math.PI / 2;
        return (
          <circle key={i} cx={size / 2 + r * Math.cos(a)} cy={size / 2 + r * Math.sin(a)}
            r="2" fill={i < lit ? "#ff4a1c" : "#55555a"} />
        );
      })}
    </svg>
  );
}
