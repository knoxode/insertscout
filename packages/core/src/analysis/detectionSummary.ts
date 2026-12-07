import {
  MIN_SUPPORTING_READS,
  resolveInsertionConfidence,
  type InsertionLocus,
} from "./insertion"

export { MIN_SUPPORTING_READS } from "./insertion"

/**
 * Read-composition diagnostics written to the run manifest by the worker.
 * Older runs may not have these fields.
 */
export type DetectionDiagnostics = {
  readsWithAlignments: number
  classified?: Record<string, number>
  plasmidMappedReads: number
  genomeMappedReads: number
  primaryChimericReads?: number
  chimericReads: number
  rescuedReads: number
}

export type DetectionVerdict =
  | "detected"
  | "candidates-only"
  | "backbone-only"
  | "no-junction"
  | "no-reads"

export type DetectionSummary = {
  verdict: DetectionVerdict
  headline: string
  bullets: string[]
  cassetteCount: number
  highConfidenceCassetteCount: number
  lowConfidenceCassetteCount: number
  backboneCount: number
  rescuedLocusCount: number
}

/**
 * Plain-language explanation of why a sample did or did not produce an
 * insertion call. Kept in core so the user screen, admin view and tests all
 * use the same wording and thresholds.
 */
export function summariseDetection(
  insertions: InsertionLocus[],
  diagnostics?: DetectionDiagnostics | null,
): DetectionSummary {
  const cassette = insertions.filter(
    (locus) => (locus.kind ?? "cassette") !== "backbone",
  )
  const highConfidenceCassette = cassette.filter(
    (locus) => resolveInsertionConfidence(locus) === "high",
  )
  const lowConfidenceCassette = cassette.filter(
    (locus) => resolveInsertionConfidence(locus) === "low",
  )
  const backbone = insertions.filter((locus) => locus.kind === "backbone")
  const rescuedLoci = insertions.filter((locus) => locus.rescued === true)

  const bullets: string[] = []

  if (diagnostics) {
    const primary =
      diagnostics.primaryChimericReads ?? diagnostics.chimericReads
    const classified = diagnostics.classified ?? {}
    const backboneOnly = classified.backbone_only ?? 0
    const cassetteOnly = classified.cassette_only ?? 0
    const plasmidOnly = Math.max(
      0,
      diagnostics.plasmidMappedReads - diagnostics.chimericReads,
    )
    const genomeOnly = Math.max(
      0,
      diagnostics.genomeMappedReads - diagnostics.chimericReads,
    )

    // Prefer the cassette/backbone split when the manifest has it. Older
    // manifests only recorded "plasmid", which could be either region.
    const tDnaOnly =
      cassetteOnly > 0 || backboneOnly > 0
        ? cassetteOnly
        : plasmidOnly

    const composition = [
      `${tDnaOnly} matched only the T-DNA cassette`,
      backboneOnly > 0
        ? `${backboneOnly} matched only the vector backbone`
        : null,
      `${genomeOnly} matched only the plant genome`,
      `${primary} spanned both`,
    ]
      .filter(Boolean)
      .join(", ")

    bullets.push(
      `${diagnostics.readsWithAlignments} read(s) aligned to the combined reference.`,
    )
    bullets.push(`${composition}.`)

    if (backboneOnly > 0) {
      bullets.push(
        "Vector-backbone reads lie outside the T-DNA borders and cannot localise a cassette insertion.",
      )
    }

    if (diagnostics.rescuedReads > 0) {
      bullets.push(
        `${diagnostics.rescuedReads} spanning read(s) were recovered from soft-clipped flanks; the primary alignment only saw one side.`,
      )
    }
  } else {
    bullets.push(
      "Read-composition diagnostics are not available for this run.",
    )
  }

  bullets.push(
    `A locus needs at least ${MIN_SUPPORTING_READS} supporting reads; single-read calls are shown as low-confidence and are not counted.`,
  )

  if (highConfidenceCassette.length > 0) {
    bullets.push(
      `${highConfidenceCassette.length} cassette junction(s) passed the support threshold.`,
    )
  }

  if (lowConfidenceCassette.length > 0) {
    bullets.push(
      `${lowConfidenceCassette.length} low-confidence cassette candidate(s) are shown but not counted.`,
    )
  }

  if (backbone.length > 0) {
    bullets.push(
      `${backbone.length} backbone junction(s) are reported separately and are not counted as cassette insertions.`,
    )
  }

  if (rescuedLoci.length > 0) {
    bullets.push(
      `${rescuedLoci.length} locus/loci include reads recovered from soft clips rather than a primary split alignment.`,
    )
  }

  const totalReads = diagnostics?.readsWithAlignments ?? null

  if (totalReads === 0) {
    return {
      verdict: "no-reads",
      headline: "No usable reads",
      bullets,
      cassetteCount: cassette.length,
      highConfidenceCassetteCount: highConfidenceCassette.length,
      lowConfidenceCassetteCount: lowConfidenceCassette.length,
      backboneCount: backbone.length,
      rescuedLocusCount: rescuedLoci.length,
    }
  }

  if (highConfidenceCassette.length > 0) {
    return {
      verdict: "detected",
      headline: `${highConfidenceCassette.length} cassette insertion${
        highConfidenceCassette.length === 1 ? "" : "s"
      } detected`,
      bullets,
      cassetteCount: cassette.length,
      highConfidenceCassetteCount: highConfidenceCassette.length,
      lowConfidenceCassetteCount: lowConfidenceCassette.length,
      backboneCount: backbone.length,
      rescuedLocusCount: rescuedLoci.length,
    }
  }

  if (lowConfidenceCassette.length > 0) {
    return {
      verdict: "candidates-only",
      headline: "Low-confidence candidate only",
      bullets,
      cassetteCount: cassette.length,
      highConfidenceCassetteCount: highConfidenceCassette.length,
      lowConfidenceCassetteCount: lowConfidenceCassette.length,
      backboneCount: backbone.length,
      rescuedLocusCount: rescuedLoci.length,
    }
  }

  if (backbone.length > 0) {
    return {
      verdict: "backbone-only",
      headline: "Only backbone junctions detected",
      bullets,
      cassetteCount: cassette.length,
      highConfidenceCassetteCount: highConfidenceCassette.length,
      lowConfidenceCassetteCount: lowConfidenceCassette.length,
      backboneCount: backbone.length,
      rescuedLocusCount: rescuedLoci.length,
    }
  }

  return {
    verdict: "no-junction",
    headline: "No T-DNA/genome junction reads",
    bullets,
    cassetteCount: cassette.length,
    highConfidenceCassetteCount: highConfidenceCassette.length,
    lowConfidenceCassetteCount: lowConfidenceCassette.length,
    backboneCount: backbone.length,
    rescuedLocusCount: rescuedLoci.length,
  }
}

/**
 * The same <100-word biological summary documented in
 * docs/insertion-inference.md.
 */
export const INFERENCE_SUMMARY =
  "TAIL-PCR products are classified by what they physically contain, not by whether a border motif is present. A read that maps partly to the T-DNA cassette (between RB and LB) and partly to the plant genome is an insertion junction; a genome–backbone junction is reported separately as aberrant vector integration. T-DNA-only and genome-only reads are common non-informative products and never become loci. Because borders are often deleted, the border motif is not required. Short genomic flanks are recovered from soft clips. A locus needs two supporting reads for high confidence; single-read calls remain low-confidence."
