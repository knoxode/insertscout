import type {
  AlignmentSegment,
  ClassifiedRead,
  Breakpoint,
  CollapsedBreakpoint,
  InsertionLocusKind,
} from "./types";
import { collapseBreakpoints } from "./collapseBreakpoints";
import { logger } from "../../../worker/logger";

const PLASMID_CONTIG = "TI_PLASMID";

const DEFAULT_MIN_SUPPORT = 2;

function kindForRead(read: ClassifiedRead): InsertionLocusKind {
  return read.class === "genome_backbone_junction"
    ? "backbone"
    : "cassette";
}

function pushBreakpoint(
  breakpoints: Breakpoint[],
  readId: string,
  segment: AlignmentSegment,
  position: number,
  kind: InsertionLocusKind,
  rescuedReadIds: Set<string>,
) {
  breakpoints.push({
    readId,
    chr: segment.refName,
    position,
    strand: segment.strand,
    kind,
    rescued: rescuedReadIds.has(readId),
  });
}

export function identInsertLoc(
  readMap: Map<string, AlignmentSegment[]>,
  classifiedReads: ClassifiedRead[],
  // optional tuning params
  maxMergeDistance = 50,
  minSupport = DEFAULT_MIN_SUPPORT,
  rescuedReadIds: Set<string> = new Set(),
): CollapsedBreakpoint[] {
  const breakpoints: Breakpoint[] = [];

  for (const read of classifiedReads) {
    if (
      read.class !== "genome_cassette_junction" &&
      read.class !== "genome_backbone_junction"
    ) {
      continue;
    }

    const segments = readMap.get(read.readId);
    if (!segments || segments.length === 0) continue;

    // Only considering genome alignments for the breakpoint coordinate.
    const genomeSegments = segments
      .filter((s) => s.refName !== PLASMID_CONTIG)
      .sort((a, b) => a.readStart - b.readStart);

    if (genomeSegments.length === 0) continue;

    const kind = kindForRead(read);
    const plasmidSegments = segments
      .filter((s) => s.refName === PLASMID_CONTIG)
      .sort((a, b) => a.readStart - b.readStart);

    // When we know where the T-DNA sits inside the read, use that side of
    // the genome alignment. This avoids emitting a spurious breakpoint on an
    // adapter/primer clip at the opposite end.
    if (plasmidSegments.length > 0) {
      const firstPlasmid = plasmidSegments[0]!;
      const lastPlasmid = plasmidSegments[plasmidSegments.length - 1]!;

      const before = genomeSegments
        .filter((s) => s.readEnd <= firstPlasmid.readStart)
        .pop();
      const after = genomeSegments.find(
        (s) => s.readStart >= lastPlasmid.readEnd,
      );

      if (before) {
        pushBreakpoint(
          breakpoints,
          read.readId,
          before,
          before.refEnd,
          kind,
          rescuedReadIds,
        );
      }
      if (after) {
        pushBreakpoint(
          breakpoints,
          read.readId,
          after,
          after.refStart,
          kind,
          rescuedReadIds,
        );
      }

      if (before || after) continue;
    }

    const first = genomeSegments[0]!;
    const last = genomeSegments[genomeSegments.length - 1]!;

    const alignedStart = first.readStart;
    const alignedEnd = last.readEnd;

    const leftClip = alignedStart;
    const rightClip = last.readLength - alignedEnd;

    if (leftClip > 0 && rightClip > 0 && first.refName === last.refName) {
      // The read is anchored on both sides of the insertion. Report the
      // midpoint of the spanned interval as a single locus.
      const midpoint = Math.floor((first.refStart + last.refEnd) / 2);
      pushBreakpoint(
        breakpoints,
        read.readId,
        first,
        midpoint,
        kind,
        rescuedReadIds,
      );
    } else {
      if (leftClip > 0) {
        pushBreakpoint(
          breakpoints,
          read.readId,
          first,
          first.refStart,
          kind,
          rescuedReadIds,
        );
      }

      if (rightClip > 0) {
        pushBreakpoint(
          breakpoints,
          read.readId,
          last,
          last.refEnd,
          kind,
          rescuedReadIds,
        );
      }
    }
  }

  logger.debug({ breakpoints }, "Identified insertion locations (raw)");

  const collapsed = collapseBreakpoints(breakpoints, maxMergeDistance);

  const supported = collapsed.map((locus) => ({
    ...locus,
    confidence:
      locus.support >= minSupport ? ("high" as const) : ("low" as const),
  }));

  logger.debug({ collapsed: supported }, "Identified insertion locations (collapsed)");

  return supported;
}
