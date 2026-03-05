import path from "path";
import fs from "fs";
import { describe, it, expect } from "vitest";

import { Orchestration } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/Orchestration";

describe("Orchestration – all samples", () => {

  const base = path.resolve(__dirname, "../test-data");
  const fastqDir = path.join(base, "input_fastq");

  const expectedInsertionsBySample: Record<string, number | number[]> = {
    Aq: 0,
    At: [1, 2],
    Hs: 2,
    Mp2: 0,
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
    .filter((f: string) => f.endsWith(".fastq.gz"));

  for (const file of fastqs) {

    it(`runs structural pipeline on ${file}`, async () => {

      const sample = extractSample(file);
      const expected = expectedInsertionsBySample[sample];

      if (expected == null) {
        throw new Error(`No expected insertion count defined for sample ${sample}`);
      }

      const result = await Orchestration({
        fastqPath: path.join(fastqDir, file),
        workspacePath: path.join(base, "tmp_workspace", file.replace(".fastq.gz", "")),
        referenceFastaPath: path.join(base, "reference_genomes/TAIR10-1.fasta"),
        assemblyFastaPath: path.join(base, "plasmid_fastas/pH7pPCO4AqADO.fa"),
        threads: 8,
        skipAlignmentToBam: true,
        dev: {
          minSupport: 1,
        }
      });

      if (!result.structuralMetrics) {
        throw new Error("Missing structuralMetrics");
      }

      const { splitReads, junctions, clusters, simpleInsertions } =
        result.structuralMetrics;

      console.log(file, {
        sample,
        splitReads,
        junctions,
        clusters,
        simpleInsertions,
        expected
      });

      // ---------------------------
      // 1️⃣ Internal consistency checks
      // ---------------------------

      expect(junctions).toBeLessThanOrEqual(splitReads * 2);
      expect(clusters).toBeLessThanOrEqual(junctions);
      expect(simpleInsertions).toBeLessThanOrEqual(clusters);

      // ---------------------------
      // 2️⃣ Biological validation
      // ---------------------------

      if (Array.isArray(expected)) {
        expect(expected).toContain(simpleInsertions);
      } else {
        expect(simpleInsertions).toBe(expected);
      }

    }, 600000);
  }
});
