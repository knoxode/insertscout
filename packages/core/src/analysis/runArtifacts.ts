import type { InsertionLocus } from "./insertion"
import type { DetectionDiagnostics } from "./detectionSummary"

/**
 * Versioned contract for the run manifest. Bump this when a field changes in
 * a way that older readers cannot safely default.
 */
export const RUN_MANIFEST_SCHEMA_VERSION = 1

export type RunManifest = {
  schemaVersion: number
  jobId: string
  createdAt: string
  files: {
    bam: string
    index: string
    insertionLoci: string
  }
  diagnostics?: DetectionDiagnostics
}

export type CreateRunManifestInput = {
  jobId: string
  bamFilename: string
  baiFilename: string
  insertionLociFilename: string
  diagnostics?: DetectionDiagnostics | null
  createdAt?: Date
}

export function createRunManifest({
  jobId,
  bamFilename,
  baiFilename,
  insertionLociFilename,
  diagnostics,
  createdAt,
}: CreateRunManifestInput): RunManifest {
  return {
    schemaVersion: RUN_MANIFEST_SCHEMA_VERSION,
    jobId,
    createdAt: (createdAt ?? new Date()).toISOString(),
    files: {
      bam: bamFilename,
      index: baiFilename,
      insertionLoci: insertionLociFilename,
    },
    ...(diagnostics ? { diagnostics } : {}),
  }
}

/**
 * Accept both the current array form and the older `{ insertions: [...] }`
 * wrapper. Unknown/malformed input becomes an empty list rather than crashing
 * a completed-project page.
 */
export function parseInsertionLoci(raw: unknown): InsertionLocus[] {
  if (Array.isArray(raw)) {
    return raw.filter(isInsertionLocus)
  }

  if (raw && typeof raw === "object") {
    const wrapped = (raw as { insertions?: unknown }).insertions
    if (Array.isArray(wrapped)) {
      return wrapped.filter(isInsertionLocus)
    }
  }

  return []
}

function isInsertionLocus(value: unknown): value is InsertionLocus {
  if (!value || typeof value !== "object") return false
  const locus = value as Partial<InsertionLocus>
  return (
    typeof locus.chr === "string" &&
    (locus.strand === "+" || locus.strand === "-") &&
    typeof locus.position === "number" &&
    typeof locus.support === "number"
  )
}

/**
 * Older manifests have no diagnostics. Only accept a fully numeric diagnostic
 * block so the UI cannot render `NaN` counts.
 */
export function parseManifestDiagnostics(
  raw: unknown,
): DetectionDiagnostics | null {
  if (!raw || typeof raw !== "object") return null

  const diagnostics = (raw as { diagnostics?: unknown }).diagnostics
  if (!diagnostics || typeof diagnostics !== "object") return null

  const candidate = diagnostics as Partial<DetectionDiagnostics>
  const requiredNumbers: Array<keyof DetectionDiagnostics> = [
    "readsWithAlignments",
    "plasmidMappedReads",
    "genomeMappedReads",
    "chimericReads",
    "rescuedReads",
  ]

  for (const key of requiredNumbers) {
    if (typeof candidate[key] !== "number") return null
  }

  if (
    candidate.classified !== undefined &&
    (typeof candidate.classified !== "object" ||
      candidate.classified === null ||
      Array.isArray(candidate.classified))
  ) {
    return null
  }

  return candidate as DetectionDiagnostics
}
