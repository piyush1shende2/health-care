import { bad } from "./http.js";

export const str = (v, name, { min = 1, max = 200, optional = false } = {}) => {
  if (v === undefined || v === null || v === "") { if (optional) return null; throw bad(`${name} is required`, "VALIDATION"); }
  if (typeof v !== "string") throw bad(`${name} must be text`, "VALIDATION");
  const s = v.trim();
  if (s.length < min || s.length > max) throw bad(`${name} must be ${min}-${max} characters`, "VALIDATION");
  // Control characters have no place in names or free text.
  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(s)) throw bad(`${name} contains invalid characters`, "VALIDATION");
  return s;
};
export const normEmail = (v, optional = true) => {
  const s = str(v, "Email", { max: 254, optional });
  if (s === null) return null;
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s)) throw bad("Enter a valid email address", "VALIDATION");
  return s.toLowerCase();
};
// Indian mobile numbers: 10 digits starting 6-9, optional +91 / 0 prefix. Stored as +91XXXXXXXXXX.
export const normMobile = (v, optional = true) => {
  const s = str(v, "Mobile number", { max: 24, optional });
  if (s === null) return null;
  const compact = s.replace(/[\s\-().]/g, "");
  if (compact.startsWith("+") && !compact.startsWith("+91")) {          // any other country: E.164 (+, up to 15 digits)
    if (!/^\+[1-9]\d{6,14}$/.test(compact)) throw bad("Enter a valid mobile number with country code", "VALIDATION");
    return compact;
  }
  const d = compact.replace(/^(\+91|91|0)(?=\d{10}$)/, "");
  if (!/^[6-9]\d{9}$/.test(d)) throw bad("Enter a valid 10-digit Indian mobile number", "VALIDATION");
  return "+91" + d;
};
export const normDob = (v) => {
  const s = str(v, "Date of birth", { optional: true });
  if (s === null) return null;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) throw bad("Date of birth must be YYYY-MM-DD", "VALIDATION");
  const d = new Date(s), t = new Date();
  if (d > t || t.getFullYear() - d.getFullYear() > 120) throw bad("Enter a valid date of birth", "VALIDATION");
  return s;
};
export function checkPassword(pw, { mobile, email, name } = {}) {
  const problems = [];
  if (typeof pw !== "string" || pw.length < 10) problems.push("at least 10 characters");
  else {
    if (pw.length > 128) problems.push("at most 128 characters");
    if (!/[a-z]/.test(pw)) problems.push("a lowercase letter");
    if (!/[A-Z]/.test(pw)) problems.push("an uppercase letter");
    if (!/\d/.test(pw)) problems.push("a digit");
    if (!/[^A-Za-z0-9]/.test(pw)) problems.push("a symbol");
    const lower = pw.toLowerCase();
    for (const part of [email?.split("@")[0], mobile?.slice(-10), name?.split(/\s+/)[0]])
      if (part && part.length >= 4 && lower.includes(part.toLowerCase())) { problems.push("no part of your name, email or mobile number"); break; }
    if (/^(password|qwerty|12345|letmein)/i.test(pw)) problems.push("something less common");
  }
  if (problems.length) throw bad("Password needs: " + problems.join(", "), "WEAK_PASSWORD");
}
export const aadhaarDigits = (v) => {
  if (typeof v !== "string" && typeof v !== "number") throw bad("Enter the 12-digit number", "VALIDATION");
  const s = String(v).replace(/ /g, "");          // spaces allowed only as visual grouping
  if (!/^\d{12}$/.test(s)) throw bad("Enter exactly 12 digits (numbers only)", "VALIDATION");
  return s;
};
export const maskAadhaar = (last4) => (last4 ? `XXXX XXXX ${last4}` : null);

export const normCoord = (v, name, min, max) => {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  if (!Number.isFinite(n) || n < min || n > max) throw bad(`${name} must be between ${min} and ${max}`, "VALIDATION");
  return Math.round(n * 1e6) / 1e6;
};
// Address block used at registration and in settings. Every part is optional.
export function parseAddress(b = {}) {
  const lat = normCoord(b.latitude, "Latitude", -90, 90), lon = normCoord(b.longitude, "Longitude", -180, 180);
  if ((lat === null) !== (lon === null)) throw bad("Give both latitude and longitude, or neither", "VALIDATION");
  const t = (k, label, max = 80) => str(b[k], label, { optional: true, max });
  const pin = t("pincode", "Postal code", 12);
  if (pin && !/^[A-Za-z0-9 -]{3,12}$/.test(pin)) throw bad("Postal code looks invalid", "VALIDATION");
  return { country: t("country", "Country"), state: t("state", "State"), district: t("district", "District"), city_village: t("city_village", "City or village"),
    locality: t("locality", "Locality"), pincode: pin, address_line: t("address_line", "Home address", 300), latitude: lat, longitude: lon };
}
