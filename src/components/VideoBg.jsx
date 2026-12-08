import { useEffect, useRef, useState } from "react";
import useInView from "../hooks/useInView.js";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Silent looping clip used as a background / thumbnail.
// - poster shows instantly (no layout jump), the video is only downloaded when near the screen
// - plays only while visible and while the tab is open, so many of them can sit on a page smoothly
// - falls back to the poster for reduced-motion users or if the file fails to load
export default function VideoBg({ clip, className = "", position = "center" }) {
  const box = useRef(null);
  const vid = useRef(null);
  const near = useInView(box, { rootMargin: "300px" });
  const visible = useInView(box, { rootMargin: "0px" });
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const still = failed || reduced();

  useEffect(() => {
    const el = vid.current;
    if (!el || still) return;
    const sync = () => {
      if (visible && !document.hidden) el.play().catch(() => {});
      else el.pause();
    };
    sync();
    document.addEventListener("visibilitychange", sync);
    return () => document.removeEventListener("visibilitychange", sync);
  }, [visible, still, near]);

  return (
    <div ref={box} className={`vbg ${ready ? "ready" : ""} ${className}`}>
      <img className="vbg-poster" src={clip.poster} alt="" loading="lazy" decoding="async" style={{ objectPosition: position }} />
      {near && !still && clip.src && (
        <video ref={vid} src={clip.src} poster={clip.poster} muted loop playsInline preload="auto"
          aria-hidden="true" tabIndex={-1} disablePictureInPicture style={{ objectPosition: position }}
          onCanPlay={() => setReady(true)} onError={() => setFailed(true)} />
      )}
    </div>
  );
}
