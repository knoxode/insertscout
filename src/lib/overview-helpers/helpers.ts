export function jobBadgeClass(status?: string | null) {
  if (!status) return "inline-block px-2 py-1 text-xs rounded bg-neutral-800 text-neutral-300";
  if (status === "RUNNING") return "inline-block px-2 py-1 text-xs rounded bg-orange-900 text-orange-300";
  if (status === "PENDING") return "inline-block px-2 py-1 text-xs rounded bg-yellow-900 text-yellow-200";
  if (status === "FAILED") return "inline-block px-2 py-1 text-xs rounded bg-red-900 text-red-300";
  if (status === "COMPLETED" || status === "SUCCESS") return "inline-block px-2 py-1 text-xs rounded bg-emerald-900 text-emerald-300";
  return "inline-block px-2 py-1 text-xs rounded bg-neutral-800 text-neutral-300";
}
