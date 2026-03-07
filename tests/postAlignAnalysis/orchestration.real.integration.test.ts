import path from "path";
import fs from "fs";
import { describe, it, expect } from "vitest";

import { runInsertionPipeline } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/runInsertionPipeline";

describe("Integration – classifyReads on real samples", () => {

  const base = path.resolve(__dirname, "../test-data");
  const fastqDir = path.join(base, "input_fastq");

  const expectedInsertionsBySample: Record<string, number | number[]> = {
    Aq1: 0,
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
    .filter((f: string) =>
      f.endsWith(".fastq.gz") && extractSample(f) === "Aq1"
    );

  for (const file of fastqs) {

    it(`classifies reads correctly for ${file}`, async () => {

      const sample = extractSample(file);
      const expected = expectedInsertionsBySample[sample];

      if (expected == null) {
        throw new Error(`No expected insertion count defined for sample ${sample}`);
      }

      const workspace = path.join(
        base,
        "tmp_workspace_classify",
        file.replace(".fastq.gz", "")
      );

      const result = await runInsertionPipeline({
        genomeFastaPath: path.join(base, "reference_genomes/TAIR10-1.fasta"),
        plasmidAssemblyPath: path.join(base, "plasmid_fastas/pH7pPCO4AqADO.fa"),
        readsFastqPath: path.join(fastqDir, file),
        workspacePath: workspace,
        threads: 8,
      });

      const classified = result.classifiedReads;

      // -----------------------------------
      // Aggregate counts by class
      // -----------------------------------

      const counts = classified.reduce((acc, r) => {
        acc[r.class] = (acc[r.class] ?? 0) + 1;
        return acc;
      }, {} as Record<string, number>);

      const total = Object.values(counts).reduce((a, b) => a + b, 0);

      console.log(`\n[${file}] Classification summary:`);
      console.log({
        totalReads: total,
        genome_only: counts.genome_only ?? 0,
        cassette_only: counts.cassette_only ?? 0,
        backbone_only: counts.backbone_only ?? 0,
        genome_cassette_junction: counts.genome_cassette_junction ?? 0,
        genome_backbone_junction: counts.genome_backbone_junction ?? 0,
        cassette_backbone_internal: counts.cassette_backbone_internal ?? 0,
        complex: counts.complex ?? 0,
        ambiguous: counts.ambiguous ?? 0,
      });

      // -----------------------------------
      // 1️⃣ Internal consistency
      // -----------------------------------

      expect(total).toBe(classified.length);

      // No read should have negative or undefined classification
      for (const r of classified) {
        expect(typeof r.class).toBe("string");
      }

      // -----------------------------------
      // 2️⃣ Biological validation
      // -----------------------------------

      const junctionReads =
        (counts.genome_cassette_junction ?? 0) +
        (counts.genome_backbone_junction ?? 0);

      if (expected === 0) {
        // Insertion-negative samples should not have junction reads
        expect(junctionReads).toBe(0);
      } else {
        // Insertion-positive samples must have junction reads
        expect(junctionReads).toBeGreaterThan(0);
      }

      // Optional: cassette-only reads should exist when insertions exist
      if (expected !== 0) {
        expect(counts.cassette_only ?? 0).toBeGreaterThan(0);
      }

    }, 600_000); // allow long runtime
  }
});
