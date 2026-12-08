import { useCallback, useState } from "react";
import VideoBg from "./VideoBg.jsx";
import VideoModal from "./VideoModal.jsx";
import { VIDEOS, REEL } from "../data/videos.js";

// Horizontal, swipeable strip of every clip. Tap one to watch it full screen with sound.
export default function Reel({ slugs = REEL }) {
  const [open, setOpen] = useState(null);
  const step = useCallback((d) => setOpen((i) => (i + d + slugs.length) % slugs.length), [slugs.length]);
  return (
    <>
      <div className="reel" role="list">
        {slugs.map((slug, i) => (
          <button key={slug} role="listitem" className="reelitem" onClick={() => setOpen(i)} aria-label={`Watch: ${VIDEOS[slug].title}`}>
            <VideoBg clip={VIDEOS[slug]} />
            <span className="reelplay" aria-hidden="true">▶</span>
            <span className="reelcap"><b>{VIDEOS[slug].title}</b><small>{VIDEOS[slug].caption}</small></span>
          </button>
        ))}
      </div>
      {open !== null && (
        <VideoModal clip={VIDEOS[slugs[open]]} onClose={() => setOpen(null)} onPrev={() => step(-1)} onNext={() => step(1)} />
      )}
    </>
  );
}
