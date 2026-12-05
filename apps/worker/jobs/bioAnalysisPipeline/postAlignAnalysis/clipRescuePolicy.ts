import type { AlignmentSegment, ClassifiedRead } from "./types";

export const PLASMID_CONTIG = "TI_PLASMID";

export type ClipSide = "left" | "right";

export type ClipCandidate = {
  readId: string;
  side: ClipSide;
  /** Start of the clip in read coordinates (0-based). */
  start: number;
  /** End of the clip in read coordinates (exclusive). */
  end: number;
  /** Full read length, so the promoted segment keeps read coordinates. */
  readLength: number;
  sequence: string;
  existingRefs: string[];
  readClass: ClassifiedRead["class"];
};

export type ClipHit = {
  target: string;
  targetStart: number;
  targetEnd: number;
  queryStart: number;
  queryEnd: number;
  strand: "+" | "-";
  mapq: number;
  matches: number;
  blockLength: number;
};

export type ClipRescuePolicy = {
  minClipLength: number;
  minAlignedLength: number;
  minMapQ: number;
  minAlignedFraction: number;
  minIdentity: number;
};

export const DEFAULT_CLIP_RESCUE_POLICY: ClipRescuePolicy = {
  minClipLength: 20,
  minAlignedLength: 25,
  minMapQ: 10,
  minAlignedFraction: 0.6,
  minIdentity: 0.8,
};

const JUNCTION_CLASSES = new Set<ClassifiedRead["class"]>([
  "genome_cassette_junction",
  "genome_backbone_junction",
  "cassette_backbone_internal",
]);

/**
 * A read is worth rescuing when it maps entirely to the plasmid or entirely
 * to the genome and leaves a long soft-clipped tail. TAIL-PCR products are
 * often <200 bp, so the genomic flank can be too short for the primary
 * alignment to emit a second segment.
 */
export function buildClipCandidates(
  read: ClassifiedRead,
  segments: AlignmentSegment[],
  minClipLength: number,
): ClipCandidate[] {
  if (segments.length === 0) return [];
  if (JUNCTION_CLASSES.has(read.class)) return [];

  const refs = new Set(segments.map((s) => s.refName));
  const onPlasmid = refs.has(PLASMID_CONTIG);
  const onGenome = Array.from(refs).some((r) => r !== PLASMID_CONTIG);

  // Only rescue reads that are pure plasmid or pure genome. A read that
  // already spans both is handled by the normal classifier.
  if (onPlasmid === onGenome) return [];

  const sorted = [...segments].sort((a, b) => a.readStart - b.readStart);
  const first = sorted[0];
  const last = sorted[sorted.length - 1];
  if (!first || !last) return [];

  const sequence = first.sequence ?? "";
  const readLength = first.readLength;
  if (sequence.length < readLength) return [];

  const existingRefs = Array.from(refs);
  const candidates: ClipCandidate[] = [];

  const leftClip = first.readStart;
  if (leftClip >= minClipLength) {
    candidates.push({
      readId: read.readId,
      side: "left",
      start: 0,
      end: leftClip,
      readLength,
      sequence: sequence.slice(0, leftClip),
      existingRefs,
      readClass: read.class,
    });
  }

  const rightClip = readLength - last.readEnd;
  if (rightClip >= minClipLength) {
    candidates.push({
      readId: read.readId,
      side: "right",
      start: readLength - rightClip,
      end: readLength,
      readLength,
      sequence: sequence.slice(readLength - rightClip),
      existingRefs,
      readClass: read.class,
    });
  }

  return candidates;
}

/**
 * Accept a clip alignment only when it is strong, covers most of the clip,
 * and switches between the plasmid and the genome. Same-contig hits are
 * structural variants or repeats, not T-DNA junctions.
 */
export function shouldPromoteClip(
  candidate: ClipCandidate,
  hit: ClipHit,
  policy: ClipRescuePolicy,
): boolean {
  const clipLength = candidate.end - candidate.start;
  if (clipLength <= 0) return false;

  const alignedQuery = hit.queryEnd - hit.queryStart;
  if (alignedQuery < policy.minAlignedLength) return false;
  if (alignedQuery / clipLength < policy.minAlignedFraction) return false;
  if (hit.mapq < policy.minMapQ) return false;
  if (hit.blockLength <= 0) return false;
  if (hit.matches / hit.blockLength < policy.minIdentity) return false;
  if (!hit.target || hit.target === "*") return false;

  const onPlasmid = candidate.existingRefs.every((r) => r === PLASMID_CONTIG);
  const onGenome = candidate.existingRefs.every((r) => r !== PLASMID_CONTIG);

  if (onPlasmid) return hit.target !== PLASMID_CONTIG;
  if (onGenome) return hit.target === PLASMID_CONTIG;

  return false;
}

/**
 * Decide whether a rescued junction belongs to the T-DNA cassette or to the
 * vector backbone. The paper's distinction matters: backbone transfer is a
 * documented artefact/aberrant integration, not the intended cassette.
 */
export function classifyClipJunction(
  candidate: ClipCandidate,
  hit: ClipHit,
  cassetteLength: number,
): "cassette" | "backbone" | null {
  const onPlasmid = candidate.existingRefs.every((r) => r === PLASMID_CONTIG);
  if (onPlasmid) {
    if (candidate.readClass === "backbone_only") return "backbone";
    if (candidate.readClass === "cassette_only") return "cassette";
    return null;
  }

  if (hit.target !== PLASMID_CONTIG) return null;

  // The clip is the plasmid/backbone side; it overlaps the cassette when any
  // of it falls before the backbone start.
  const overlapsCassette =
    hit.targetStart < cassetteLength && hit.targetEnd > 0;

  return overlapsCassette ? "cassette" : "backbone";
}
