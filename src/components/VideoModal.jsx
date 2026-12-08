import { useEffect, useRef } from "react";

// Full-screen player with sound and controls. Esc or a click outside closes it.
export default function VideoModal({ clip, onClose, onPrev, onNext }) {
  const closeBtn = useRef(null);
  const vid = useRef(null);

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const k = (e) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft" && onPrev) onPrev();
      if (e.key === "ArrowRight" && onNext) onNext();
    };
    window.addEventListener("keydown", k);
    return () => {
      window.removeEventListener("keydown", k);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose, onPrev, onNext]);

  useEffect(() => { vid.current?.play().catch(() => {}); }, [clip.src]);

  return (
    <div className="vmodal" role="dialog" aria-modal="true" aria-label={clip.title} onClick={onClose}>
      <div className="vmodal-in" onClick={(e) => e.stopPropagation()}>
        <video key={clip.src} ref={vid} src={clip.src} poster={clip.poster} controls autoPlay playsInline loop preload="auto" />
        <div className="vmodal-bar">
          <div><b>{clip.title}</b><small>{clip.caption}</small></div>
          <div className="row">
            {onPrev && <button className="btn ghost sm" onClick={onPrev} aria-label="Previous video">←</button>}
            {onNext && <button className="btn ghost sm" onClick={onNext} aria-label="Next video">→</button>}
            <button ref={closeBtn} className="btn sm" onClick={onClose}>Close</button>
          </div>
        </div>
      </div>
    </div>
  );
}
