import { useEffect, useState } from "react";

// Simple localStorage-backed state. Everything stays in THIS browser only.
export default function useStore(key, initial) {
  const k = "hc:" + key;
  const [value, setValue] = useState(() => {
    try {
      const s = localStorage.getItem(k);
      return s ? JSON.parse(s) : initial;
    } catch {
      return initial;
    }
  });
  useEffect(() => {
    try { localStorage.setItem(k, JSON.stringify(value)); } catch { /* storage full or blocked */ }
  }, [k, value]);
  return [value, setValue];
}

export const uid = (p = "HC") => p + "-" + Math.random().toString(36).slice(2, 8).toUpperCase();
export const stamp = () => new Date().toLocaleString("en-IN");
