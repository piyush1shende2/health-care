import { forbidden, notFound } from "../lib/http.js";

// Effective permissions for one role profile. Pure server-side decision: used by every guarded endpoint.
export function profileAccess(app, user, assignmentId, permission) {
  const a = app.db.prepare(`SELECT a.*, r.name role_name, r.slug role_slug FROM user_role_assignments a JOIN roles r ON r.id=a.role_id
    WHERE a.id=? AND a.user_id=? AND a.deleted_at IS NULL`).get(assignmentId, user.id);
  if (!a) return { found: false };
  const granted = app.db.prepare("SELECT p.code FROM role_permissions rp JOIN permissions p ON p.id=rp.permission_id WHERE rp.role_id=?").all(a.role_id).map((r) => r.code);
  const denied = new Set(app.db.prepare("SELECT permission_code c FROM profile_permissions WHERE assignment_id=? AND effect='DENY' AND revoked_at IS NULL").all(a.id).map((r) => r.c));
  let reason = null;
  if (user.account_status !== "ACTIVE") reason = "ACCOUNT_" + user.account_status;
  else if (a.status !== "APPROVED") reason = "PROFILE_" + a.status;
  const allowed = reason ? [] : granted.filter((c) => !denied.has(c));
  return { found: true, assignment: a, granted, denied: [...denied], allowed, reason, can: permission ? allowed.includes(permission) : undefined };
}

// Middleware for any future module route: requireProfilePermission(app, "clinical.prescribe")
export const requireProfilePermission = (app, permission) => (ctx) => {
  const pid = ctx.params.profileId || ctx.req.headers["x-profile-id"] || ctx.session?.active_profile_id;
  if (!pid) throw forbidden("Select a profile first", "NO_ACTIVE_PROFILE");
  const r = profileAccess(app, ctx.user, pid, permission);
  if (!r.found) throw notFound("Profile not found");   // another person's profile id looks identical to a missing one
  if (!r.can) throw forbidden(r.reason ? `This profile cannot do that right now (${r.reason.toLowerCase().replace("_", " ")})` : "This profile does not have that permission", r.reason || "PERMISSION_DENIED");
  ctx.profile = r;
};
