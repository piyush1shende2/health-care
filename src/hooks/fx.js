import { useEffect, useState } from "react";

const reduced = () =>
  typeof window !== "undefined" && window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

// Text that "decodes" from random characters, like the video's typewriter text.
export function useScramble(text, ms = 800) {
  const [out, setOut] = useState(reduced() ? text : "");
  useEffect(() => {
    if (reduced()) { setOut(text); return; }
    const chars = "#_/\\|<>+-=*0123456789ABCDEF";
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      const n = Math.floor(p * text.length);
      let s = text.slice(0, n);
      for (let i = n; i < text.length; i++) {
        s += text[i] === " " || text[i] === "_" ? text[i] : chars[Math.floor(Math.random() * chars.length)];
      }
      setOut(p < 1 ? s : text);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, ms]);
  return out;
}

// Counts up to a number; non-numeric values are returned as they are.
export function useCountUp(value, ms = 1000) {
  const target = Number(value);
  const numeric = Number.isFinite(target);
  const [n, setN] = useState(numeric && !reduced() ? 0 : target);
  useEffect(() => {
    if (!numeric || reduced()) { setN(target); return; }
    const start = performance.now();
    let raf;
    const tick = (now) => {
      const p = Math.min(1, (now - start) / ms);
      setN(Math.round(target * (1 - Math.pow(1 - p, 3))));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, numeric, ms]);
  return numeric ? n : value;
}

export function useCycle(list, ms = 1900) {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((x) => (x + 1) % list.length), ms);
    return () => clearInterval(t);
  }, [list, ms]);
  return list[i];
}

export function useClock() {
  const [d, setD] = useState(new Date());
  useEffect(() => {
    const t = setInterval(() => setD(new Date()), 15000);
    return () => clearInterval(t);
  }, []);
  return d;
}
