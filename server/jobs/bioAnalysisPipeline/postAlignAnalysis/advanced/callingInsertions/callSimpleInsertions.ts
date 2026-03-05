// file: callSimpleInsertions.ts
import { LB_BORDER, RB_BORDER } from "server/jobs/bioAnalysisPipeline/generalHelpers/plasmidRelatedHelpers";
import type {
  InsertionEvent,
  JunctionCluster,
  StructuralClassification
} from "../types";
import { buildClusterMap, extractPlasmidSegments, majorityStrand } from "./helpers/helpers";

/**
 * Parameters expected (update your SimpleCallParams type accordingly)
 */

type SimpleCopyStructure =
  | "single"
  | "tandem-direct"
  | "tandem-inverted"
  | "rearranged";

type SimpleCallParams = {
  cassetteLength: number;
  rotatedPlasmidSequence: string; // canonical rotated plasmid (cassette first)
  backboneStart: number;          // first base index of backbone region (>= cassetteLength)
  boundaryTolerance?: number;     // defaults
  rearrangementGap?: number;      // gap threshold when judging contiguous coverage
};

function rc(s: string) {
  const m: Record<string, string> = { A: "T", T: "A", G: "C", C: "G", a: "t", t: "a", g: "c", c: "g" };
  return s.split("").reverse().map(ch => m[ch] ?? ch).join("");
}

/**
 * Merge/normalize intervals [start,end)
 */
function mergeIntervals(intervals: [number, number][]) {
  if (intervals.length === 0) return [];
  intervals.sort((a, b) => a[0] - b[0]);
  const out: [number, number][] = [];
  let [curS, curE] = intervals[0];
  for (let i = 1; i < intervals.length; i++) {
    const [s, e] = intervals[i];
    if (s <= curE) curE = Math.max(curE, e);
    else {
      out.push([curS, curE]);
      curS = s; curE = e;
    }
  }
  out.push([curS, curE]);
  return out;
}

/**
 * Clip intervals to cassette range [0, cassetteLength)
 */
function clipToCassette(intervals: [number, number][], cassetteLength: number) {
  const out: [number, number][] = [];
  for (const [s, e] of intervals) {
    const cs = Math.max(0, Math.min(s, cassetteLength));
    const ce = Math.max(0, Math.min(e, cassetteLength));
    if (ce > cs) out.push([cs, ce]);
  }
  return mergeIntervals(out);
}

/**
 * Build coverage intervals on cassette from plasmid segments.
 * Segments may extend into backbone (we clip).
 */
function coverageOnCassette(segs: { start: number; end: number }[], cassetteLength: number) {
  const raw: [number, number][] = segs.map(s => [s.start, s.end]);
  return clipToCassette(raw, cassetteLength);
}

/**
 * Turn merged intervals into deletion gaps relative to full cassette
 */
function gapsFromCoverage(merged: [number, number][], cassetteLength: number) {
  const gaps: { start: number; end: number; length: number }[] = [];
  let cur = 0;
  for (const [s, e] of merged) {
    if (s > cur) {
      gaps.push({ start: cur, end: s, length: s - cur });
    }
    cur = Math.max(cur, e);
  }
  if (cur < cassetteLength) gaps.push({ start: cur, end: cassetteLength, length: cassetteLength - cur });
  return gaps;
}

/**
 * Extract inserted sequence (concatenate fragments in read-order)
 * spits back the concatenation (with reverse complement applied for '-' strand fragments)
 */
function extractInsertedSequence(segs: { start: number; end: number; strand?: "+" | "-" }[], plasmidSeq: string) {
  const ordered = [...segs].sort((a, b) => a.start - b.start);
  let seq = "";
  for (const s of ordered) {
    // guard boundaries
    const a = Math.max(0, Math.min(plasmidSeq.length, s.start));
    const b = Math.max(0, Math.min(plasmidSeq.length, s.end));
    if (b <= a) continue;
    let frag = plasmidSeq.slice(a, b);
    if (s.strand === "-") frag = rc(frag);
    seq += frag;
  }
  return seq;
}

/**
 * Updated callSimpleInsertions with deletion / composite detection
 */
export function callSimpleInsertions(
  simpleInsertions: InsertionEvent[],
  clusters: JunctionCluster[] | Map<string, JunctionCluster>,
  {
    cassetteLength,
    rotatedPlasmidSequence,
    backboneStart,
    boundaryTolerance = 20,
    rearrangementGap = 200,
  }: SimpleCallParams
): InsertionEvent[] {
  const clusterMap = buildClusterMap(clusters);
  const results: InsertionEvent[] = [];

  for (const ev of simpleInsertions) {
    const L = clusterMap.get(ev.leftClusterId);
    const R = clusterMap.get(ev.rightClusterId);
    if (!L || !R) continue;

    const leftSegs = extractPlasmidSegments(L);
    const rightSegs = extractPlasmidSegments(R);
    const segs = [...leftSegs, ...rightSegs];
    if (segs.length === 0) continue;

    const coords = segs.flatMap((s) => [s.start, s.end]);
    const minCoord = Math.min(...coords);
    const maxCoord = Math.max(...coords);
    const span = maxCoord - minCoord;

    const touchesLB = minCoord <= boundaryTolerance;
    const touchesRB = maxCoord >= cassetteLength - boundaryTolerance;
    const containsBackbone = maxCoord >= backboneStart;

    const insertedSequence = extractInsertedSequence(
      segs,
      rotatedPlasmidSequence
    );
    const insertedLength = insertedSequence.length;

    const merged = coverageOnCassette(
      segs.map((s) => ({ start: s.start, end: s.end })),
      cassetteLength
    );

    const coveredLength = merged.reduce(
      (acc, [s, e]) => acc + (e - s),
      0
    );

    const gaps = gapsFromCoverage(merged, cassetteLength);
    const copyEstimate = coveredLength / cassetteLength;

    const orderedByRead = [...segs].sort((a, b) => a.start - b.start);
    let contiguous = true;
    for (let i = 1; i < orderedByRead.length; i++) {
      if (
        orderedByRead[i].start - orderedByRead[i - 1].end >
        rearrangementGap
      ) {
        contiguous = false;
        break;
      }
    }

    const leftStrand = majorityStrand(leftSegs) ?? "+";
    const rightStrand = majorityStrand(rightSegs) ?? "+";

    let tandemType: "none" | "direct" | "inverted" = "none";
    if (copyEstimate > 1.4) {
      const uniq = new Set(segs.map((s) => s.strand ?? "+"));
      tandemType = uniq.size === 1 ? "direct" : "inverted";
    }

    const largeGaps = gaps.filter(
      (g) => g.length > Math.max(10, cassetteLength * 0.02)
    );

    const hasLargeInternalDeletion =
      largeGaps.length > 0 && coveredLength > 0;

    let copyStructure: SimpleCopyStructure;

    if (!contiguous && copyEstimate < 1.3)
      copyStructure = "rearranged";
    else if (copyEstimate <= 1.5)
      copyStructure = "single";
    else
      copyStructure =
        tandemType === "direct"
          ? "tandem-direct"
          : "tandem-inverted";

    const borderSeqLB = LB_BORDER;
    const borderSeqRB = RB_BORDER;

    const hasLB =
      touchesLB || insertedSequence.includes(borderSeqLB);
    const hasRB =
      touchesRB || insertedSequence.includes(borderSeqRB);

    let completeness: "full" | "partial" | "missing-borders";

    const nearlyFull =
      Math.abs(coveredLength - cassetteLength) <=
      Math.max(50, cassetteLength * 0.05);

    if (hasLB && hasRB && nearlyFull)
      completeness = "full";
    else if (hasLB || hasRB)
      completeness = "partial";
    else
      completeness = "missing-borders";

    let classification: StructuralClassification;

    if (copyStructure === "rearranged") {
      classification = {
        kind: "simple",
        orientation:
          leftStrand === rightStrand
            ? leftStrand === "+"
              ? "forward"
              : "reverse"
            : "forward",
        copyStructure: "rearranged",
        description: `Non-contiguous plasmid fragments (span=${span}, covered=${coveredLength})`,
      };
    } else if (
      copyStructure === "tandem-direct" ||
      copyStructure === "tandem-inverted"
    ) {
      classification = {
        kind: "simple",
        orientation:
          leftStrand === rightStrand
            ? leftStrand === "+"
              ? "forward"
              : "reverse"
            : "forward",
        copyStructure,
        completeness:
          completeness === "missing-borders"
            ? "partial"
            : completeness,
      };
    } else {
      classification = {
        kind: "simple",
        orientation:
          leftStrand === rightStrand
            ? leftStrand === "+"
              ? "forward"
              : "reverse"
            : "forward",
        copyStructure: "single",
        completeness,
        description: hasLargeInternalDeletion
          ? `Internal deletion(s): ${largeGaps.length}`
          : undefined,
      };
    }

    ev.insertedSequence = insertedSequence;
    ev.insertedLength = insertedLength;
    ev.structure = classification;

    results.push(ev);
  }

  return results;
}
