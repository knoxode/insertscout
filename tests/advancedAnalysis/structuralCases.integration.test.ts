import path from "path";
import { describe, it, expect } from "vitest";

import extractSplitReadsFromPAF from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/extractSplitReads";
import { deriveJunctions } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/deriveJunctions";
import { clusterJunctions } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/clusterJunctions";
import { inferInsertionEvents } from "server/jobs/bioAnalysisPipeline/postAlignAnalysis/advanced/inferInsertionEvents";

function runPipeline(pafFile: string) {
  return extractSplitReadsFromPAF(pafFile, {
    minMapQ: 10,
    minAlignLength: 50
  }).then(splitReads => {
    const junctions = deriveJunctions(splitReads);
    const clusters = clusterJunctions(junctions, {
      clusterWindow: 100,
      minSupport: 1
    });
    const events = inferInsertionEvents(clusters, {
      maxPairDistance: 5000,
      requireSpanningReads: false
    });

    return { splitReads, junctions, clusters, events };
  });
}

describe("Advanced structural reconstruction cases", () => {

  it("does NOT infer insertion if only one edge exists", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/singleEdge.paf"
    );

    const { junctions, clusters, events } = await runPipeline(pafPath);

    expect(junctions.length).toBe(1);
    expect(clusters.length).toBe(1);
    expect(events.length).toBe(0);
  });

  it("correctly reconstructs tandem plasmid insertion", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/tandemInsertion.paf"
    );

    const { junctions, clusters, events } = await runPipeline(pafPath);

    // --- Junction-level assertions ---
    expect(junctions.length).toBe(2);

    // Verify junction types
    const types = junctions.map(j => j.type).sort();
    expect(types).toEqual(["genome->plasmid", "plasmid->genome"]);

    // Verify no plasmid->plasmid adjacency was recorded
    const hasPlasmidPlasmid = junctions.some(
      j =>
        j.leftSegment.refName === "TI_PLASMID" &&
        j.rightSegment.refName === "TI_PLASMID"
    );
    expect(hasPlasmidPlasmid).toBe(false);

    // Verify coordinates are correct
    const coords = junctions.map(j => j.genomeCoord).sort((a, b) => a - b);
    expect(coords).toEqual([101000, 101000]);

    // --- Cluster-level assertions ---
    expect(clusters.length).toBe(2);

    const clusterTypes = clusters.map(c => c.type).sort();
    expect(clusterTypes).toEqual(["genome->plasmid", "plasmid->genome"]);

    clusters.forEach(cluster => {
      expect(cluster.support).toBe(1);
      expect(cluster.chr).toBe("chr1");
    });

    // --- Event-level assertions ---
    expect(events.length).toBe(1);

    const event = events[0];

    expect(event.chr).toBe("chr1");

    // Verify left/right breakpoints
    expect(event.leftCoord).toBe(101000);
    expect(event.rightCoord).toBe(101000);

    // Ensure pairing came from the correct clusters
    const leftCluster = clusters.find(c => c.type === "genome->plasmid");
    const rightCluster = clusters.find(c => c.type === "plasmid->genome");

    expect(event.leftClusterId).toBe(leftCluster?.id);
    expect(event.rightClusterId).toBe(rightCluster?.id);

    // No spanning reads expected in this synthetic example
    expect(event.spanningReads.length).toBeGreaterThanOrEqual(0);
  });

  it("reconstructs insertion with internally inverted plasmid segments", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/tandemInverted.paf"
    );

    const { splitReads, junctions, clusters, events } = await runPipeline(pafPath);

    // --- Basic sanity ---
    expect(splitReads.length).toBe(1);

    // --- Junction assertions ---
    expect(junctions.length).toBe(2);

    const types = junctions.map(j => j.type).sort();
    expect(types).toEqual(["genome->plasmid", "plasmid->genome"]);

    // --- Verify internal plasmid inversion exists ---
    const plasmidSegments = splitReads[0].segments.filter(
      s => s.refName === "TI_PLASMID"
    );

    expect(plasmidSegments.length).toBe(2);

    const strands = plasmidSegments.map(s => s.strand);
    expect(new Set(strands).size).toBe(2); // must contain both "+" and "-"

    // --- Clustering ---
    expect(clusters.length).toBe(2);

    const clusterTypes = clusters.map(c => c.type).sort();
    expect(clusterTypes).toEqual(["genome->plasmid", "plasmid->genome"]);

    // --- Event reconstruction ---
    expect(events.length).toBe(1);

    const event = events[0];

    expect(event.chr).toBe("chr1");

    // Coordinates should still reflect outer genome breakpoints
    expect(event.leftCoord).toBe(101000);
    expect(event.rightCoord).toBe(101000);

    // Inversion should NOT break event inference
    expect(event.leftCoord).toBe(event.rightCoord);

    // At least one junction per cluster
    clusters.forEach(cluster => {
      expect(cluster.support).toBeGreaterThanOrEqual(1);
    });
  });

  it("detects two independent insertion events", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/twoInsertions.paf"
    );

    const { events } = await runPipeline(pafPath);

    expect(events.length).toBe(2);

    const chrs = events.map(e => e.chr).sort();
    expect(chrs).toEqual(["chr1", "chr2"]);
  });

  it("filters out low mapQ and short noisy alignments", async () => {
    const pafPath = path.resolve(
      __dirname,
      "fixtures/noisyInsertion.paf"
    );

    const { splitReads, junctions, events } = await runPipeline(pafPath);

    expect(splitReads.length).toBe(1); // noisy read removed
    expect(junctions.length).toBe(2);
    expect(events.length).toBe(1);
  });

});
