// Tiny API client. Access tokens live in memory only; the refresh token is an httpOnly cookie the page cannot read.
function makeClient(refreshUrl) {
  let token = null;
  const listeners = new Set();
  async function raw(method, url, body, tok) {
    const res = await fetch("/api/v1" + url, {
      method, credentials: "same-origin",
      headers: { "Content-Type": "application/json", "X-Requested-With": "healthcare-connect", ...(tok ? { Authorization: "Bearer " + tok } : {}) },
      body: body !== undefined && method !== "GET" ? JSON.stringify(body) : undefined,
    });
    let json = {}; try { json = await res.json(); } catch { /* empty body */ }
    return { ok: res.ok, status: res.status, json };
  }
  let refreshing = null;
  const refresh = () => (refreshing ??= raw("POST", refreshUrl, {}).then((r) => {
    refreshing = null;
    if (r.ok) { token = r.json.access_token; return r.json; }
    token = null; return null;
  }));
  async function call(method, url, body) {
    let r = await raw(method, url, body, token);
    if (r.status === 401 && token && url !== refreshUrl && (await refresh())) r = await raw(method, url, body, token);
    if (!r.ok) {
      if (r.status === 401) { token = null; listeners.forEach((f) => f()); }
      const e = r.json.error || {}; throw Object.assign(new Error(e.message || "Request failed"), { status: r.status, code: e.code, extra: e });
    }
    return r.json;
  }
  return {
    get: (u) => call("GET", u), post: (u, b = {}) => call("POST", u, b), patch: (u, b) => call("PATCH", u, b), del: (u) => call("DELETE", u),
    setToken: (t) => { token = t; }, hasToken: () => !!token, tryRefresh: refresh, onExpire: (f) => { listeners.add(f); return () => listeners.delete(f); },
  };
}
export const userApi = makeClient("/auth/refresh");
export const adminApi = makeClient("/admin/auth/refresh");

export const tone = (s = "") => ({
  APPROVED: "green", VERIFIED: "green", ACTIVE: "green", FORMAT_ACCEPTED: "amber",
  PENDING_VERIFICATION: "amber", PENDING: "amber", SUBMITTED: "amber", UNDER_REVIEW: "amber", OTP_SENT: "amber", PENDING_REVIEW: "amber", DRAFT: "grey", NOT_STARTED: "grey", NOT_VERIFIED: "grey", NOT_PROVIDED: "grey",
  REJECTED: "red", FAILED: "red", SUSPENDED: "red", FROZEN: "blue", DEACTIVATED: "grey", EXPIRED: "grey",
}[s] || "grey");
export const label = (s = "") => s.replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());
export const fileToBase64 = (file) => new Promise((res, rej) => {
  const r = new FileReader(); r.onload = () => res(String(r.result).split(",")[1]); r.onerror = rej; r.readAsDataURL(file);
});
