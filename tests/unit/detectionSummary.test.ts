import { describe, expect, it } from "bun:test";

import {
  summariseDetection,
  type DetectionDiagnostics,
} from "../../packages/core/src/analysis/detectionSummary";
import type { InsertionLocus } from "../../packages/core/src/analysis/insertion";

function locus(overrides: Partial<InsertionLocus> = {}): InsertionLocus {
  return {
    chr: "chr1",
    strand: "+",
    position: 1000,
    positions: [1000],
    supportingReads: ["r1"],
    support: 1,
    kind: "cassette",
    confidence: "high",
    ...overrides,
  };
}

const noJunctionDiagnostics: DetectionDiagnostics = {
  readsWithAlignments: 268,
  classified: { backbone_only: 268 },
  plasmidMappedReads: 268,
  genomeMappedReads: 0,
  primaryChimericReads: 0,
  chimericReads: 0,
  rescuedReads: 0,
};

describe("summariseDetection", () => {
  it("explains a run with no junction reads using the read composition", () => {
    const summary = summariseDetection([], noJunctionDiagnostics);

    expect(summary.verdict).toBe("no-junction");
    expect(summary.headline).toBe("No T-DNA/genome junction reads");
    expect(summary.bullets.join(" ")).toContain(
      "268 matched only the vector backbone",
    );
    expect(summary.bullets.join(" ")).toContain(
      "cannot localise a cassette insertion",
    );
  });

  it("distinguishes cassette-only reads from backbone-only reads", () => {
    const summary = summariseDetection([], {
      readsWithAlignments: 50,
      classified: { cassette_only: 50 },
      plasmidMappedReads: 50,
      genomeMappedReads: 0,
      primaryChimericReads: 0,
      chimericReads: 0,
      rescuedReads: 0,
    });

    expect(summary.bullets.join(" ")).toContain(
      "50 matched only the T-DNA cassette",
    );
    expect(summary.bullets.join(" ")).not.toContain("vector backbone");
  });

  it("flags a locus that was recovered from a soft-clipped flank", () => {
    const summary = summariseDetection(
      [locus({ support: 2, rescued: true, rescuedSupport: 1 })],
      {
        readsWithAlignments: 268,
        plasmidMappedReads: 268,
        genomeMappedReads: 2,
        primaryChimericReads: 1,
        chimericReads: 2,
        rescuedReads: 1,
      },
    );

    expect(summary.verdict).toBe("detected");
    expect(summary.headline).toBe("1 cassette insertion detected");
    expect(summary.bullets.join(" ")).toContain(
      "1 spanning read(s) were recovered from soft-clipped flanks",
    );
    expect(summary.bullets.join(" ")).toContain(
      "include reads recovered from soft clips",
    );
  });

  it("keeps a single-read call but does not count it", () => {
    const summary = summariseDetection(
      [locus({ support: 1, confidence: "low", rescued: true })],
      {
        readsWithAlignments: 10,
        plasmidMappedReads: 10,
        genomeMappedReads: 1,
        primaryChimericReads: 0,
        chimericReads: 1,
        rescuedReads: 1,
      },
    );

    expect(summary.verdict).toBe("candidates-only");
    expect(summary.highConfidenceCassetteCount).toBe(0);
    expect(summary.lowConfidenceCassetteCount).toBe(1);
    expect(summary.bullets.join(" ")).toContain("not counted");
  });

  it("derives low confidence for an older single-read locus without a confidence field", () => {
    const legacyLocus = {
      chr: "chr1",
      strand: "+",
      position: 1000,
      positions: [1000],
      supportingReads: ["r1"],
      support: 1,
      kind: "cassette",
    } satisfies InsertionLocus;

    const summary = summariseDetection([legacyLocus], {
      readsWithAlignments: 10,
      plasmidMappedReads: 10,
      genomeMappedReads: 1,
      primaryChimericReads: 0,
      chimericReads: 1,
      rescuedReads: 0,
    });

    expect(summary.verdict).toBe("candidates-only");
    expect(summary.highConfidenceCassetteCount).toBe(0);
    expect(summary.lowConfidenceCassetteCount).toBe(1);
  });

  it("reports backbone junctions separately from cassette insertions", () => {
    const summary = summariseDetection(
      [locus({ kind: "backbone", support: 5 })],
      noJunctionDiagnostics,
    );

    expect(summary.verdict).toBe("backbone-only");
    expect(summary.cassetteCount).toBe(0);
    expect(summary.backboneCount).toBe(1);
    expect(summary.bullets.join(" ")).toContain(
      "not counted as cassette insertions",
    );
  });

  it("degrades gracefully when an older run has no diagnostics", () => {
    const summary = summariseDetection([locus({ support: 3 })]);

    expect(summary.verdict).toBe("detected");
    expect(summary.bullets.join(" ")).toContain(
      "diagnostics are not available",
    );
  });
});
