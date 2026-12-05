import { describe, expect, it } from "bun:test";

import {
  buildClipCandidates,
  classifyClipJunction,
  DEFAULT_CLIP_RESCUE_POLICY,
  shouldPromoteClip,
  type ClipHit,
} from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/clipRescuePolicy";
import { collapseBreakpoints } from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/collapseBreakpoints";
import { identInsertLoc } from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/identifyInsertionLoc";
import type {
  AlignmentSegment,
  ClassifiedRead,
} from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/types";

function segment(
  overrides: Partial<AlignmentSegment> & Pick<AlignmentSegment, "readId" | "readStart" | "readEnd" | "refName">,
): AlignmentSegment {
  const readLength = overrides.readLength ?? 200;
  const refStart = overrides.refStart ?? 1000;
  const refEnd = overrides.refEnd ?? 1100;

  return {
    readLength,
    readStart: overrides.readStart,
    readEnd: overrides.readEnd,
    refName: overrides.refName,
    refLength: overrides.refLength ?? 1_000_000,
    refStart,
    refEnd,
    leftClip: overrides.leftClip ?? overrides.readStart,
    rightClip: overrides.rightClip ?? readLength - overrides.readEnd,
    strand: overrides.strand ?? "+",
    mapQ: overrides.mapQ ?? 60,
    alnLen: overrides.alnLen ?? refEnd - refStart,
    sequence: overrides.sequence ?? "A".repeat(readLength),
    cigar: overrides.cigar,
  };
}

function classified(
  readId: string,
  cls: ClassifiedRead["class"],
  alignments: AlignmentSegment[],
): ClassifiedRead {
  return {
    readId,
    class: cls,
    alignments,
    isStructurallyComplex: false,
  };
}

const plasmid = "TI_PLASMID";

describe("clip rescue candidate selection", () => {
  it("proposes the clipped tail of a plasmid-only read", () => {
    const read = classified("r1", "cassette_only", []);
    const seg = segment({
      readId: "r1",
      readLength: 200,
      readStart: 40,
      readEnd: 200,
      refName: plasmid,
      refStart: 0,
      refEnd: 160,
    });
    read.alignments = [seg];

    const candidates = buildClipCandidates(read, [seg], 20);

    expect(candidates).toHaveLength(1);
    expect(candidates[0]?.side).toBe("left");
    expect(candidates[0]?.start).toBe(0);
    expect(candidates[0]?.end).toBe(40);
    expect(candidates[0]?.readLength).toBe(200);
  });

  it("ignores reads that already span both references", () => {
    const read = classified("r2", "genome_cassette_junction", []);
    const genome = segment({
      readId: "r2",
      readStart: 0,
      readEnd: 80,
      refName: "chr1",
    });
    const plasmidSeg = segment({
      readId: "r2",
      readStart: 80,
      readEnd: 200,
      refName: plasmid,
    });
    read.alignments = [genome, plasmidSeg];

    expect(buildClipCandidates(read, [genome, plasmidSeg], 20)).toHaveLength(0);
  });

  it("ignores short clips", () => {
    const read = classified("r3", "genome_only", []);
    const seg = segment({
      readId: "r3",
      readLength: 200,
      readStart: 10,
      readEnd: 200,
      refName: "chr1",
    });
    read.alignments = [seg];

    expect(buildClipCandidates(read, [seg], 20)).toHaveLength(0);
  });
});

function hit(overrides: Partial<ClipHit> = {}): ClipHit {
  return {
    target: "chr1",
    targetStart: 5000,
    targetEnd: 5035,
    queryStart: 0,
    queryEnd: 35,
    strand: "+",
    mapq: 60,
    matches: 34,
    blockLength: 35,
    ...overrides,
  };
}

describe("clip rescue promotion rules", () => {
  const candidate = {
    readId: "r1",
    side: "left" as const,
    start: 0,
    end: 40,
    readLength: 200,
    sequence: "A".repeat(40),
    existingRefs: [plasmid],
    readClass: "cassette_only" as const,
  };

  it("promotes a plasmid read whose clip hits the genome", () => {
    expect(
      shouldPromoteClip(candidate, hit(), DEFAULT_CLIP_RESCUE_POLICY),
    ).toBe(true);
  });

  it("rejects a clip that hits the same plasmid", () => {
    expect(
      shouldPromoteClip(
        candidate,
        hit({ target: plasmid }),
        DEFAULT_CLIP_RESCUE_POLICY,
      ),
    ).toBe(false);
  });

  it("rejects low MAPQ, low coverage and low identity", () => {
    expect(
      shouldPromoteClip(candidate, hit({ mapq: 2 }), DEFAULT_CLIP_RESCUE_POLICY),
    ).toBe(false);
    expect(
      shouldPromoteClip(
        candidate,
        hit({ queryEnd: 10 }),
        DEFAULT_CLIP_RESCUE_POLICY,
      ),
    ).toBe(false);
    expect(
      shouldPromoteClip(
        candidate,
        hit({ matches: 20, blockLength: 40 }),
        DEFAULT_CLIP_RESCUE_POLICY,
      ),
    ).toBe(false);
  });

  it("promotes a genome read whose clip hits the plasmid", () => {
    expect(
      shouldPromoteClip(
        { ...candidate, existingRefs: ["chr1"], readClass: "genome_only" },
        hit({ target: plasmid, targetStart: 100, targetEnd: 135 }),
        DEFAULT_CLIP_RESCUE_POLICY,
      ),
    ).toBe(true);
  });
});

describe("cassette vs backbone classification", () => {
  const base = {
    readId: "r1",
    side: "left" as const,
    start: 0,
    end: 40,
    readLength: 200,
    sequence: "",
    existingRefs: [plasmid],
    readClass: "cassette_only" as const,
  };

  it("keeps cassette-only and backbone-only reads distinct", () => {
    expect(
      classifyClipJunction(base, hit(), 5000),
    ).toBe("cassette");
    expect(
      classifyClipJunction(
        { ...base, readClass: "backbone_only" },
        hit(),
        5000,
      ),
    ).toBe("backbone");
  });

  it("classifies a plasmid clip by its overlap with the cassette", () => {
    const genome = { ...base, existingRefs: ["chr1"], readClass: "genome_only" as const };

    expect(
      classifyClipJunction(
        genome,
        hit({ target: plasmid, targetStart: 100, targetEnd: 300 }),
        5000,
      ),
    ).toBe("cassette");

    expect(
      classifyClipJunction(
        genome,
        hit({ target: plasmid, targetStart: 6000, targetEnd: 6200 }),
        5000,
      ),
    ).toBe("backbone");
  });
});

describe("breakpoint collapsing", () => {
  it("keeps cassette and backbone loci separate at the same coordinate", () => {
    const loci = collapseBreakpoints(
      [
        { readId: "a", chr: "chr1", position: 100, strand: "+", kind: "cassette" },
        { readId: "b", chr: "chr1", position: 100, strand: "+", kind: "backbone" },
      ],
      50,
    );

    expect(loci).toHaveLength(2);
    expect(loci.map((l) => l.kind).sort()).toEqual(["backbone", "cassette"]);
  });
});

describe("junction side selection", () => {
  it("uses the genome end adjacent to the plasmid", () => {
    const genome = segment({
      readId: "r1",
      readLength: 200,
      readStart: 0,
      readEnd: 80,
      refName: "chr1",
      refStart: 1000,
      refEnd: 1080,
      strand: "+",
    });
    const plasmidSeg = segment({
      readId: "r1",
      readLength: 200,
      readStart: 80,
      readEnd: 200,
      refName: plasmid,
      refStart: 0,
      refEnd: 120,
    });
    const readMap = new Map([["r1", [genome, plasmidSeg]]]);
    const reads = [
      classified("r1", "genome_cassette_junction", [genome, plasmidSeg]),
    ];

    const loci = identInsertLoc(readMap, reads, 50, 2);

    expect(loci).toHaveLength(1);
    expect(loci[0]?.position).toBe(1080);
    expect(loci[0]?.kind).toBe("cassette");
    expect(loci[0]?.confidence).toBe("low");
  });

  it("uses the other genome end when the plasmid is on the left", () => {
    const plasmidSeg = segment({
      readId: "r2",
      readLength: 200,
      readStart: 0,
      readEnd: 120,
      refName: plasmid,
      refStart: 0,
      refEnd: 120,
    });
    const genome = segment({
      readId: "r2",
      readLength: 200,
      readStart: 120,
      readEnd: 200,
      refName: "chr1",
      refStart: 2000,
      refEnd: 2080,
      strand: "-",
    });
    const readMap = new Map([["r2", [plasmidSeg, genome]]]);
    const reads = [
      classified("r2", "genome_cassette_junction", [plasmidSeg, genome]),
    ];

    const loci = identInsertLoc(readMap, reads, 50, 2);

    expect(loci).toHaveLength(1);
    expect(loci[0]?.position).toBe(2000);
    expect(loci[0]?.strand).toBe("-");
  });
});
