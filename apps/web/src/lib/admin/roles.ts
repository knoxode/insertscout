export type AdminCandidate = { role?: string | null } | null | undefined;

export function isAdmin(user: AdminCandidate): boolean {
  return user?.role === "admin";
}
