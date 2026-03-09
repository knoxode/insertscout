import { AlignmentSegment } from "../postAlignAnalysis/types";
import { ExtractOpts } from "../types";

/**
:* Structural summary of how a read aligns.
 * This is alignment topology only — not biological classification.
 */
export type AlignmentTopology = {
  cleaned: AlignmentSegment[];
  segmentCount: number;
  hasReferenceSwitch: boolean;
  hasReadGap: boolean;
  hasLargeSoftClip: boolean;
};

/**
 * Sort segments by readStart and remove overlapping segments.
 * Assumes segments belong to the same read.
 */
export function cleanAndSortSegments(
  segments: AlignmentSegment[]
): AlignmentSegment[] {

  if (segments.length === 0) return [];

  const sorted = [...segments].sort(
    (a, b) => a.readStart - b.readStart
  );

  const cleaned: AlignmentSegment[] = [];
  // Keep only non-overlapping forward-progressing segments
  const overlapTolerance = 5; // bases

  for (const seg of sorted) {
    if (cleaned.length === 0) {
      cleaned.push(seg);
      continue;
    }

    const prev = cleaned[cleaned.length - 1];


    if (seg.readStart >= prev.readEnd - overlapTolerance) {
      cleaned.push(seg);
    }
  }

  return cleaned;
}

/**
 * Analyze alignment topology for a read.
 *
 * Computes structural properties only.
 * Does NOT assign biological meaning.
 */
export function analyzeAlignmentTopology(
  segments: AlignmentSegment[],
  opts: Required<ExtractOpts>,
): AlignmentTopology | null {

  if (segments.length === 0) return null;

  const cleaned = cleanAndSortSegments(segments);
  if (cleaned.length === 0) return null;

  const { minReadGap, softClipThreshold } = opts;

  //Detects reads in with Alignment segments align to two different references (genome OR plasmid)
  const hasReferenceSwitch = cleaned.some((seg, i) => i > 0 && seg.refName !== cleaned[i - 1].refName);

  const hasReadGap = cleaned.some((seg, i) => i > 0 && (seg.readStart - cleaned[i - 1].readEnd) >= minReadGap);

  const hasLargeSoftClip = cleaned.some(seg => seg.leftClip >= softClipThreshold || seg.rightClip >= softClipThreshold);

  return {
    cleaned,
    segmentCount: cleaned.length,
    hasReferenceSwitch,
    hasReadGap,
    hasLargeSoftClip
  };
}
