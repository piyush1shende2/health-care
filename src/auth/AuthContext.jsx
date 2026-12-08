import { createContext, useContext, useEffect, useState, useCallback } from "react";
import { userApi } from "./api.js";

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let alive = true;
    (async () => {
      const r = await userApi.tryRefresh();           // silent sign-in from the httpOnly refresh cookie
      if (alive && r) setUser(r.user);
      if (alive) setReady(true);
    })();
    const off = userApi.onExpire(() => setUser(null));
    return () => { alive = false; off(); };
  }, []);

  const accept = useCallback((r) => { userApi.setToken(r.access_token); setUser(r.user); return r.user; }, []);
  const login = async (identifier, password) => accept(await userApi.post("/auth/login", { identifier, password }));
  const register = async (body) => accept(await userApi.post("/auth/register", body));
  const logout = async () => { try { await userApi.post("/auth/logout"); } catch { /* already signed out */ } userApi.setToken(null); setUser(null); };
  const reload = async () => { const r = await userApi.get("/users/me"); setUser(r.user); return r.user; };

  return <Ctx.Provider value={{ user, ready, login, register, logout, reload }}>{children}</Ctx.Provider>;
}
