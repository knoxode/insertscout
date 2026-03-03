import path from "path";
import { describe, it, expect } from "vitest";

import extractSplitReadsFromPAF from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/extractSplitReads";
import { deriveJunctions } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/deriveJunctions";
import { clusterJunctions } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/clusterJunctions";
import { inferInsertionEvents } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/inferInsertionEvents";
describe("Simple insertion reconstruction", () => {
  it("reconstructs a single insertion event", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/simpleInsertion.paf"
    );

    const splitReads = await extractSplitReadsFromPAF(pafPath);

    expect(splitReads.length).toBe(1);

    const junctions = deriveJunctions(splitReads);
    expect(junctions.length).toBe(2);

    const clusters = clusterJunctions(junctions, {
      clusterWindow: 50,
      minSupport: 1,
    });

    expect(clusters.length).toBe(2);

    const events = inferInsertionEvents(clusters, {
      maxPairDistance: 1000,
      requireSpanningReads: false,
    });

    expect(events.length).toBe(1);
    expect(events[0].chr).toBe("chr1");
  });
});
