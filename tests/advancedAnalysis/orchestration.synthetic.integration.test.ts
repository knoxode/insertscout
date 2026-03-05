import path from "path";
import { describe, it, expect } from "vitest";

import { Orchestration } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/Orchestration";

describe("Orchestration – synthetic PAF cases", () => {

  it("reconstructs simple full insertion end-to-end", async () => {

    const workspace = path.resolve(__dirname, "tmp_workspace");

    const pafPath = path.resolve(
      __dirname,
      "fixtures/simpleInsertion.paf"
    );

    const result = await Orchestration({
      fastqPath: "unused.fastq",
      workspacePath: workspace,
      referenceFastaPath: "unused_genome.fa",
      assemblyFastaPath: "unused_plasmid.fa",
      threads: 1,
      dev: {
        enabled: true,
        verbose: false,
        existingCombinedReferencePath: "dummy_combined.fa",
        existingPafPath: pafPath,
        existingCassetteLength: 5000 // synthetic value
      },
      skipAlignmentToBam: true,
    });

    const events = result.insertionEvents;

    expect(events.length).toBe(1);

    const ev = events[0];

    expect(ev.chr).toBe("chr1");

    // Check structural classification exists
    expect(ev.structure).toBeDefined();
    expect(ev.structure.kind).toBe("simple");

    if (ev.structure.kind === "simple") {
      expect(ev.structure.copyStructure).toBe("single");
      expect(ev.structure.completeness).toBe("full");
    }

  });

});
