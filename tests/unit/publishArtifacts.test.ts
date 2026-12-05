import { describe, expect, it } from "bun:test";

import { isWorkspaceIntermediateArtifact } from "../../apps/worker/jobs/bioAnalysisPipeline/publishJobResults";

describe("workspace artifact filtering", () => {
  it("skips the combined reference and its index", () => {
    expect(isWorkspaceIntermediateArtifact("genome.fasta")).toBe(true);
    expect(isWorkspaceIntermediateArtifact("genome.fasta.fai")).toBe(true);
    expect(isWorkspaceIntermediateArtifact("rotated_plasmid.fasta")).toBe(true);
    expect(
      isWorkspaceIntermediateArtifact("combinedReference.fasta"),
    ).toBe(true);
    expect(
      isWorkspaceIntermediateArtifact("combinedReference.fasta.fai"),
    ).toBe(true);
  });

  it("publishes the actual sample artifacts", () => {
    expect(isWorkspaceIntermediateArtifact("alignment.sorted.bam")).toBe(false);
    expect(isWorkspaceIntermediateArtifact("alignment.sorted.bam.bai")).toBe(
      false,
    );
    expect(isWorkspaceIntermediateArtifact("insertionLoci.json")).toBe(false);
    expect(isWorkspaceIntermediateArtifact("manifest.json")).toBe(false);
  });
});
