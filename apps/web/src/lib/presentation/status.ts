import {
  PROVENANCE_LABEL,
  ROLE_LABEL,
  STATUS_LABEL,
  type ReferenceProvenance,
  type UserRole,
} from "@insertscout/core/domain/vocabulary";

/**
 * Presentation mapping for domain vocabulary. Tailwind classes live in web,
 * not in core, so the worker never imports UI concerns.
 */

const PILL_BASE =
  "inline-flex items-center rounded px-2 py-1 text-xs font-medium";

export type BadgeVariant = "default" | "secondary" | "destructive" | "outline";

/** Background/text classes for a status pill. */
export function statusPillClass(status?: string | null): string {
  switch (status) {
    case "RUNNING":
      return `${PILL_BASE} bg-orange-900 text-orange-300`;
    case "PENDING":
      return `${PILL_BASE} bg-yellow-900 text-yellow-200`;
    case "RETRYING":
      return `${PILL_BASE} bg-sky-900 text-sky-200`;
    case "FAILED":
      return `${PILL_BASE} bg-red-900 text-red-300`;
    case "COMPLETED":
    case "SUCCESS":
      return `${PILL_BASE} bg-emerald-900 text-emerald-300`;
    case "DRAFT":
      return `${PILL_BASE} bg-blue-900 text-blue-200`;
    case "ANALYSIS_RUNNING":
      return `${PILL_BASE} bg-amber-900 text-amber-200`;
    case "ANALYSIS_COMPLETE":
      return `${PILL_BASE} bg-emerald-900 text-emerald-300`;
    case "ANALYSIS_FAILED":
      return `${PILL_BASE} bg-red-900 text-red-300`;
    case "UPLOADING":
      return `${PILL_BASE} bg-sky-900 text-sky-200`;
    case "READY":
      return `${PILL_BASE} bg-emerald-900 text-emerald-300`;
    case "DELETING":
      return `${PILL_BASE} bg-amber-900 text-amber-200`;
    default:
      return `${PILL_BASE} bg-neutral-800 text-neutral-300`;
  }
}

/** Variant for the shadcn `Badge` component. */
export function statusBadgeVariant(
  status?: string | null,
): BadgeVariant {
  switch (status) {
    case "COMPLETED":
    case "READY":
    case "ANALYSIS_COMPLETE":
      return "default";
    case "RUNNING":
    case "UPLOADING":
    case "RETRYING":
      return "secondary";
    case "FAILED":
    case "ANALYSIS_FAILED":
      return "destructive";
    default:
      return "outline";
  }
}

export function statusLabel(status?: string | null): string {
  if (!status) return "—";
  return (
    STATUS_LABEL[status as keyof typeof STATUS_LABEL] ??
    status.replaceAll("_", " ")
  );
}

/** Text colour for provenance badges. */
export function provenanceClass(provenance?: string | null): string {
  switch (provenance) {
    case "SYSTEM":
      return "text-xs font-medium uppercase tracking-wide text-indigo-400";
    case "USER":
      return "text-xs font-medium uppercase tracking-wide text-emerald-400";
    default:
      return "text-xs font-medium uppercase tracking-wide text-amber-400";
  }
}

export function provenanceLabel(provenance?: string | null): string {
  if (!provenance) return "—";
  return (
    PROVENANCE_LABEL[provenance as ReferenceProvenance] ?? provenance
  );
}

export function roleBadgeVariant(role?: string | null): BadgeVariant {
  switch (role) {
    case "admin":
      return "default";
    case "developer":
      return "secondary";
    default:
      return "outline";
  }
}

export function roleLabel(role?: string | null): string {
  if (!role) return "—";
  return ROLE_LABEL[role as UserRole] ?? role;
}

/** Text colour for the project status line in the project header. */export function projectStatusClass(status?: string | null): string {
  switch (status) {
    case "DRAFT":
      return "text-blue-400";
    case "ANALYSIS_RUNNING":
      return "text-amber-400";
    case "ANALYSIS_COMPLETE":
      return "text-emerald-400";
    case "ANALYSIS_FAILED":
      return "text-red-400";
    case "ARCHIVED":
      return "text-neutral-400";
    default:
      return "text-white";
  }
}

/** Outline chip used for log levels (pino levels, lowercase). */
const LEVEL_CHIP_BASE =
  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wider";

export function logLevelClass(level?: string | null): string {
  switch ((level ?? "").toLowerCase()) {
    case "fatal":
    case "error":
      return `${LEVEL_CHIP_BASE} border-red-800/80 bg-red-950/40 text-red-300`;
    case "warn":
      return `${LEVEL_CHIP_BASE} border-amber-700/70 bg-amber-950/30 text-amber-200`;
    case "info":
      return `${LEVEL_CHIP_BASE} border-sky-800/70 bg-sky-950/30 text-sky-300`;
    case "debug":
    case "trace":
      return `${LEVEL_CHIP_BASE} border-neutral-700/80 bg-neutral-900/60 text-neutral-400`;
    case "raw":
      // Plain-text line with no level of its own (native Postgres/Redis).
      return `${LEVEL_CHIP_BASE} border-dashed border-neutral-700 bg-transparent text-neutral-400`;
    default:
      return `${LEVEL_CHIP_BASE} border-neutral-700/80 bg-neutral-900/60 text-neutral-300`;
  }
}

/** Left accent bar for a log row, keyed by level. */
export function logLevelAccent(level?: string | null): string {
  switch ((level ?? "").toLowerCase()) {
    case "fatal":
    case "error":
      return "border-l-red-600/80";
    case "warn":
      return "border-l-amber-500/80";
    case "info":
      return "border-l-sky-600/70";
    case "debug":
    case "trace":
      return "border-l-neutral-600/70";
    case "raw":
      return "border-l-neutral-700/60 border-l-dashed";
    default:
      return "border-l-neutral-700/60";
  }
}

/** Solid level colour for charts (stacked log histogram). */
export function logLevelColor(level?: string | null): string {
  switch ((level ?? "").toLowerCase()) {
    case "fatal":
    case "error":
      return "#ef4444";
    case "warn":
      return "#f59e0b";
    case "info":
      return "#0ea5e9";
    case "debug":
    case "trace":
      return "#737373";
    default:
      return "#525252";
  }
}
