// Rocky relief backdrop (SVG lighting filter), like the video's stone surface.
export default function Backdrop() {
  return (
    <div className="rock" aria-hidden="true">
      <svg width="100%" height="100%" preserveAspectRatio="none">
        <filter id="rockf" x="0" y="0" width="100%" height="100%">
          <feTurbulence type="fractalNoise" baseFrequency="0.011 0.022" numOctaves="5" seed="11" result="n" />
          <feDiffuseLighting in="n" lightingColor="#c9c9cc" surfaceScale="7" diffuseConstant="1.05">
            <feDistantLight azimuth="235" elevation="36" />
          </feDiffuseLighting>
        </filter>
        <rect width="100%" height="100%" filter="url(#rockf)" />
      </svg>
      <div className="rockshade" />
    </div>
  );
}
