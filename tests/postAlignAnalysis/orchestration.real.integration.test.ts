import path from "path";
import fs from "fs";
import { describe, it, expect } from "bun:test";

import { runInsertionPipeline } from "../../apps/worker/jobs/bioAnalysisPipeline/postAlignAnalysis/runInsertionPipeline";

describe("Integration – classifyReads on real samples", () => {

  const base = path.resolve(import.meta.dir, "../test-data");
  const fastqDir = path.join(base, "input_fastq");

  const expectedInsertions: Record<
    "border_sequence" | "plasmid_assembly",
    Record<string, number | number[]>
  > = {
    border_sequence: {
      Aq: 0,
      Aq1: 0,
      At: [1, 2],
      Hs: 2,
      Mp1: 1,
      Mp2: 0,
    },

    plasmid_assembly: {
      // currently unreliable
      Aq: 0,
      Aq1: 0,
      At: 0,
      Hs: 1,
      Mp1: 0,
      Mp2: 0,
    }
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
      f.endsWith(".fastq.gz")
    );

  for (const file of fastqs) {

    for (const mode of ["plasmid_assembly", "border_sequence"] as const) {

      it(`classifies reads correctly for ${file} [mode=${mode}]`, async () => {

        const sample = extractSample(file);
        const expected = expectedInsertions[mode][sample];

        if (expected == null) {
          throw new Error(`No expected insertion count defined for sample ${sample}`);
        }

        const workspace = path.join(
          base,
          `tmp_workspace_classify_${mode}`,
          file.replace(".fastq.gz", "")
        );

        const result = await runInsertionPipeline({
          genomeFastaPath: path.join(base, "reference_genomes/TAIR10-1.fasta"),
          plasmidAssemblyPath:
            mode === "plasmid_assembly"
              ? path.join(base, "plasmid_fastas/pH7pPCO4AqADO.fa")
              : undefined,
          readsFastqPath: path.join(fastqDir, file),
          workspacePath: workspace,
          threads: 8,
          mode
        });

        const classified = result.classifiedReads;

        const counts = classified.reduce((acc, r) => {
          acc[r.class] = (acc[r.class] ?? 0) + 1;
          return acc;
        }, {} as Record<string, number>);

        const total = Object.values(counts).reduce((a, b) => a + b, 0);

        console.log(`\n[${file}] Mode=${mode} Classification summary:`);
        console.log({
          totalReads: total,
          ...counts
        });

        // -----------------------------------
        // 1️⃣ Internal consistency
        // -----------------------------------

        expect(total).toBe(classified.length);

        for (const r of classified) {
          expect(typeof r.class).toBe("string");
        }

        // -----------------------------------
        // 2️⃣ Biological validation
        // -----------------------------------

        const junctionReads =
          (counts.genome_cassette_junction ?? 0) +
          (counts.genome_backbone_junction ?? 0);

        if (Array.isArray(expected)) {
          expect(junctionReads).toBeGreaterThanOrEqual(expected[0]);
          expect(junctionReads).toBeLessThanOrEqual(expected[1]);
        } else if (expected === 0) {
          expect(junctionReads).toBe(0);
        } else {
          expect(junctionReads).toBe(expected);
        }

        // -----------------------------------
        // 3️⃣ Mode-specific expectations
        // -----------------------------------

        if (mode === "plasmid_assembly") {

          if (expected !== 0) {
            expect(counts.cassette_only ?? 0).toBeGreaterThan(0);
          }

        } else {
          // border mode should never produce cassette/backbone-only reads
          expect(counts.cassette_only ?? 0).toBe(0);
          expect(counts.backbone_only ?? 0).toBe(0);
        }

      }, 600_000);
    }
  }
});
