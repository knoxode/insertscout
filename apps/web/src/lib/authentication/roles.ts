export type RoleCandidate = { role?: string | null } | null | undefined;

export function isAdmin(user: RoleCandidate): boolean {
  return user?.role === "admin";
}

/**
 * Roles allowed to use developer-facing conveniences (for example, replaying
 * the onboarding slides). Admin currently implies developer, so existing
 * installations keep working.
 *
 * When a dedicated developer role is assigned to non-admin users, add
 * "developer" to their role. If the two capabilities should diverge later,
 * remove "admin" from this list.
 */
const DEVELOPER_ROLES = new Set(["admin", "developer"]);

export function isDeveloper(user: RoleCandidate): boolean {
  return typeof user?.role === "string" && DEVELOPER_ROLES.has(user.role);
}
