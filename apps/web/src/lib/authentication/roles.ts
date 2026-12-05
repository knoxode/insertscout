export type RoleCandidate =
  | { role?: string | null; roles?: string[] | null }
  | null
  | undefined;

function hasRole(user: RoleCandidate, role: string): boolean {
  if (Array.isArray(user?.roles) && user.roles.includes(role)) {
    return true;
  }

  // Legacy fallback until every row has been backfilled into `roles`.
  return user?.role === role;
}

export function isAdmin(user: RoleCandidate): boolean {
  return hasRole(user, "admin");
}

/**
 * Developer-facing conveniences (for example, replaying the onboarding
 * slides) are additive. Admin does not imply developer.
 */
export function isDeveloper(user: RoleCandidate): boolean {
  return hasRole(user, "developer");
}
