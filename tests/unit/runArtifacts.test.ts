import { describe, expect, it } from "bun:test";

import {
  createRunManifest,
  parseInsertionLoci,
  parseManifestDiagnostics,
  RUN_MANIFEST_SCHEMA_VERSION,
} from "../../packages/core/src/analysis/runArtifacts";

describe("run manifest contract", () => {
  it("writes the versioned manifest shape the UI expects", () => {
    const manifest = createRunManifest({
      jobId: "job-1",
      bamFilename: "alignment.sorted.bam",
      baiFilename: "alignment.sorted.bam.bai",
      insertionLociFilename: "insertionLoci.json",
      createdAt: new Date("2026-12-05T22:00:00.000Z"),
      diagnostics: {
        readsWithAlignments: 10,
        classified: { backbone_only: 10 },
        plasmidMappedReads: 10,
        genomeMappedReads: 0,
        primaryChimericReads: 0,
        chimericReads: 0,
        rescuedReads: 0,
      },
    });

    expect(manifest.schemaVersion).toBe(RUN_MANIFEST_SCHEMA_VERSION);
    expect(manifest.createdAt).toBe("2026-12-05T22:00:00.000Z");
    expect(manifest.files).toEqual({
      bam: "alignment.sorted.bam",
      index: "alignment.sorted.bam.bai",
      insertionLoci: "insertionLoci.json",
    });
    expect(manifest.diagnostics?.classified).toEqual({ backbone_only: 10 });
  });

  it("omits diagnostics for older callers", () => {
    const manifest = createRunManifest({
      jobId: "job-1",
      bamFilename: "a.bam",
      baiFilename: "a.bam.bai",
      insertionLociFilename: "insertionLoci.json",
    });

    expect(manifest.diagnostics).toBeUndefined();
  });
});

describe("insertionLoci contract", () => {
  const locus = {
    chr: "chr1",
    strand: "+",
    position: 100,
    positions: [100],
    supportingReads: ["r1"],
    support: 1,
    kind: "cassette",
    confidence: "low",
    rescued: true,
    rescuedSupport: 1,
  };

  it("accepts the current array form and preserves provenance fields", () => {
    const parsed = parseInsertionLoci([locus]);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]?.kind).toBe("cassette");
    expect(parsed[0]?.confidence).toBe("low");
    expect(parsed[0]?.rescued).toBe(true);
  });

  it("accepts the older wrapped form", () => {
    const parsed = parseInsertionLoci({ insertions: [locus] });
    expect(parsed).toHaveLength(1);
  });

  it("drops malformed entries instead of breaking a completed page", () => {
    const parsed = parseInsertionLoci([
      locus,
      { chr: "chr1" },
      null,
      "not-a-locus",
    ]);
    expect(parsed).toHaveLength(1);
  });

  it("returns an empty list for unknown shapes", () => {
    expect(parseInsertionLoci(null)).toEqual([]);
    expect(parseInsertionLoci({})).toEqual([]);
    expect(parseInsertionLoci("nope")).toEqual([]);
  });
});

describe("manifest diagnostics contract", () => {
  const valid = {
    readsWithAlignments: 268,
    classified: { backbone_only: 268 },
    plasmidMappedReads: 268,
    genomeMappedReads: 0,
    primaryChimericReads: 0,
    chimericReads: 0,
    rescuedReads: 0,
  };

  it("accepts a complete diagnostics block", () => {
    expect(parseManifestDiagnostics({ diagnostics: valid })).toEqual(valid);
  });

  it("returns null for an older manifest without diagnostics", () => {
    expect(parseManifestDiagnostics({ files: {} })).toBeNull();
    expect(parseManifestDiagnostics(null)).toBeNull();
  });

  it("rejects incomplete or non-numeric counts", () => {
    expect(parseManifestDiagnostics({ diagnostics: {} })).toBeNull();
    expect(
      parseManifestDiagnostics({
        diagnostics: { ...valid, readsWithAlignments: "many" },
      }),
    ).toBeNull();
  });

  it("rejects a malformed classified map", () => {
    expect(
      parseManifestDiagnostics({
        diagnostics: { ...valid, classified: ["backbone_only"] },
      }),
    ).toBeNull();
  });
});
