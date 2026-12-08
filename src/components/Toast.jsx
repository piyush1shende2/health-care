import { createContext, useCallback, useContext, useState } from "react";

const Ctx = createContext(() => {});
export const useToast = () => useContext(Ctx);

// Notifications slide in at the top-right of the screen (used for simulated OTPs).
export function ToastProvider({ children }) {
  const [items, setItems] = useState([]);
  const close = useCallback((id) => setItems((l) => l.filter((x) => x.id !== id)), []);
  const toast = useCallback((title, body, ms = 600000) => {
    const id = Math.random().toString(36).slice(2);
    setItems((l) => [...l, { id, title, body }]);
    setTimeout(() => close(id), ms);       // codes stay visible for their full 10-minute life, or until closed
  }, [close]);
  return (
    <Ctx.Provider value={toast}>
      {children}
      <div className="toasts" aria-live="polite">
        {items.map((t) => (
          <div key={t.id} className="toast" role="status">
            <button className="toastx" aria-label="Dismiss" onClick={() => close(t.id)}>×</button>
            <b>{t.title}</b>
            <div className="toastbody">{t.body}</div>
          </div>
        ))}
      </div>
    </Ctx.Provider>
  );
}
