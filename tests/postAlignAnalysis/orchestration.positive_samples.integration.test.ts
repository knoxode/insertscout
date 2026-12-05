import path from "path";
import fs from "fs";
import { describe, it, expect } from "bun:test";

import { runInsertionPipeline } from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/runInsertionPipeline";

describe("Integration – border_sequence (expected positives only)", () => {

  const base = path.resolve(import.meta.dir, "../test-data");
  const fastqDir = path.join(base, "input_fastq");

  // Only expected-positive samples for border mode
  const expectedPositives: Record<string, number | number[]> = {
    At: [1, 2],
    Hs: 2,
    Mp1: 1,
  };

  function extractSample(file: string): string {
    const parts = file.split("_");
    if (parts.length < 2) {
      throw new Error(`Cannot extract sample from filename: ${file}`);
    }
    return parts[1];
  }

  const fastqs: string[] = fs
    .readdirSync(fastqDir)
    .filter((f: string) => f.endsWith(".fastq.gz"))
    .filter((file) => {
      const sample = extractSample(file);
      return sample in expectedPositives;
    });

  for (const file of fastqs) {

    it(`detects expected junctions for ${file} [border_sequence]`, async () => {

      const sample = extractSample(file);
      const expected = expectedPositives[sample];

      const workspace = path.join(
        base,
        `tmp_workspace_border_positive`,
        file.replace(".fastq.gz", "")
      );

      const result = await runInsertionPipeline({
        genomeFastaPath: path.join(base, "reference_genomes/TAIR10-1.fasta"),
        readsFastqPath: path.join(fastqDir, file),
        workspacePath: workspace,
        threads: 8,
        mode: "border_sequence"
      });

      const classified = result.classifiedReads;

      const counts = classified.reduce((acc, r) => {
        acc[r.class] = (acc[r.class] ?? 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const total = Object.values(counts).reduce((a, b) => a + b, 0);

      console.log(`\n[${file}] Border-positive summary:`);
      console.log({
        totalReads: total,
        ...counts
      });

      // -----------------------------
      // Internal consistency
      // -----------------------------

      expect(total).toBe(classified.length);

      // -----------------------------
      // Junction validation
      // -----------------------------

      const junctionReads =
        (counts.genome_cassette_junction ?? 0) +
        (counts.genome_backbone_junction ?? 0);

      if (Array.isArray(expected)) {
        expect(junctionReads).toBeGreaterThanOrEqual(expected[0]);
        expect(junctionReads).toBeLessThanOrEqual(expected[1]);
      } else {
        expect(junctionReads).toBe(expected);
      }

      // Border mode should never yield cassette-only/backbone-only
      expect(counts.cassette_only ?? 0).toBe(0);
      expect(counts.backbone_only ?? 0).toBe(0);

    }, 600_000);
  }
});
