import path from "path";
import fs from "fs";
import { runAlignment } from "../../Alignment";
import { runAlignmentBAM } from "../../combineReferences/buildCombinedAlignmentBAM";
import BuildCombinedReference from "../../combineReferences/buildCombinedReference";
import type { AdvancedAnalysisResult } from "../../types";
import filterUnmappedReads from "../../filterUnmappedReads";
import extractSplitReadsFromBAM from "./extractSplitReads";
import { deriveJunctions } from "./deriveJunctions";
import { clusterJunctions } from "./clusterJunctions";
import { DevOptions } from "./types";
import { pairInsertionBoundaries } from "./inferInsertionBoundaries";
import { callSimpleInsertions } from "./callingInsertions/callSimpleInsertions";

export async function Orchestration({
  fastqPath,
  workspacePath,
  referenceFastaPath,
  assemblyFastaPath,
  threads,
  dev,
  skipAlignmentToBam = false,
}: {
  fastqPath: string;
  workspacePath: string;
  referenceFastaPath: string;
  assemblyFastaPath: string;
  threads: number;
  dev?: DevOptions;
  skipAlignmentToBam: boolean;
}): Promise<AdvancedAnalysisResult> {

  const now = () => new Date().toISOString();

  async function runStage<T>(name: string, fn: () => Promise<T>): Promise<T> {
    const start = Date.now();
    console.log(`${now()} [Orchestration] ▶ START ${name}`);
    try {
      const result = await fn();
      const duration = Date.now() - start;
      console.log(`${now()} [Orchestration] ✔ END ${name} (${duration} ms)`);
      return result;
    } catch (err) {
      const duration = Date.now() - start;
      console.error(`${now()} [Orchestration] ✖ FAIL ${name} (${duration} ms)`);
      throw err;
    }
  }

  const pipelineStart = Date.now();
  console.log(`${now()} [Orchestration] ===== PIPELINE START =====`);

  const isDev = dev?.enabled === true;

  // ---------------------------
  // 1. Combined Reference
  // ---------------------------

  let combinedReferencePath: string;
  let cassetteLength: number;

  if (isDev && dev?.existingCombinedReferencePath) {
    combinedReferencePath = dev.existingCombinedReferencePath;

    if (dev.existingCassetteLength == null) {
      throw new Error(
        "Dev mode requires existingCassetteLength when using existingCombinedReferencePath."
      );
    }

    cassetteLength = dev.existingCassetteLength;
  } else {
    const ref = await runStage("BuildCombinedReference", async () =>
      BuildCombinedReference({
        genomeFastaPath: referenceFastaPath,
        assemblyFastaPath: assemblyFastaPath,
        workspacePath,
      })
    );

    combinedReferencePath = ref.combinedReferencePath;
    cassetteLength = ref.cassetteLength;
    const rotatedPlasmidSequence = ref.rotatedPlasmidSequence;
    const backboneStart = ref.backboneStart;
  }

  // ---------------------------
  // 2. Alignment (PAF)
  // ---------------------------

  let bamPath: string;

  if (isDev && dev?.existingBamPath) {
    bamPath = dev.existingBamPath;
  } else {
    const bamResult = await runStage("Alignment to BAM", async () =>
      runAlignmentBAM({
        fastqPath,
        referencePath: combinedReferencePath,
        outputPath: workspacePath,
        threads,
      })
    );

    bamPath = bamResult.bamPath;
  }

  // ---------------------------
  // 3. BAM (optional)
  // ---------------------------

  if (!(isDev && dev?.existingBamPath) && !skipAlignmentToBam) {
    const { bamPath: alignedOutBam } = await runStage(
      "Alignment to BAM",
      async () =>
        runAlignment({
          fastqPath,
          referencePath: combinedReferencePath,
          outputPath: workspacePath,
          threads,
        })
    );

    await runStage("Filter unmapped reads", async () =>
      filterUnmappedReads({
        inputBam: alignedOutBam,
        outputPath: workspacePath,
        threads,
      })
    );
  }

  // ---------------------------
  // 4. Structural Pipeline
  // ---------------------------

  const splitReads = await runStage(
    "Extract split reads from BAM",
    async () =>
      extractSplitReadsFromBAM(bamPath, {
        minMapQ: 0,
        minAlignLength: 20,
      })
  );

  console.log(`${now()} [Orchestration] SplitReads: ${splitReads.length}`);
  console.log(
    `${now()} [Orchestration] SplitReads summary: ` +
    `total=${splitReads.length}, ` +
    `multiSegment=${splitReads.filter(r => r.segments.length > 1).length}`
  );
  console.log(
    "Soft-clipped reads:",
    splitReads.filter(r =>
      r.segments.some(s =>
        (s as any).leftClip >= 50 || (s as any).rightClip >= 50
      )
    ).length
  );
  const junctions = await runStage("Derive junctions", async () =>
    Promise.resolve(deriveJunctions(splitReads))
  );

  console.log(`${now()} [Orchestration] Junctions: ${junctions.length}`);

  const byChr = new Map<string, number>();
  for (const j of junctions) {
    byChr.set(j.genomeChr, (byChr.get(j.genomeChr) ?? 0) + 1);
  }

  console.log(
    `${now()} [Orchestration] Junction distribution by chromosome:`,
    Object.fromEntries(byChr)
  );
  console.log(
    `${now()} [Orchestration] Raw junctions:`,
    junctions.map(j => ({
      chr: j.genomeChr,
      coord: j.genomeCoord,
      type: j.type
    }))
  );

  const clusters = await runStage("Cluster junctions", async () =>
    Promise.resolve(
      clusterJunctions(junctions, {
        clusterWindow: 500,
        minSupport: dev?.minSupport ?? 2,
      })
    )
  );

  console.log(`${now()} [Orchestration] Clusters: ${clusters.length}`);
  const supportStats = clusters.map(c => c.support);
  const maxSupport = Math.max(...supportStats, 0);
  const avgSupport =
    supportStats.length > 0
      ? supportStats.reduce((a, b) => a + b, 0) / supportStats.length
      : 0;

  console.log(
    `${now()} [Orchestration] Cluster support stats: ` +
    `n=${clusters.length}, avg=${avgSupport.toFixed(2)}, max=${maxSupport}`
  );
  console.log(
    `${now()} [Orchestration] Cluster types:`,
    clusters.map(c => ({ id: c.id, type: c.type, chr: c.chr }))
  );

  console.log("Individual Cluster details:", clusters.map(c => ({
    chr: c.chr,
    coord: c.consensus,
    type: c.type
  })));

  const { simpleInsertions } = await runStage(
    "Pair insertion boundaries",
    async () => Promise.resolve(pairInsertionBoundaries(clusters, 300000))
  );

  console.log(
    `${now()} [Orchestration] Simple boundary pairs: ${simpleInsertions.length}`
  );

  const classifiedSimple = await runStage(
    "Call simple insertions",
    async () =>
      Promise.resolve(
        callSimpleInsertions(simpleInsertions, clusters, {
          cassetteLength,
        })
      )
  );

  console.log(
    `${now()} [Orchestration] Classified simple insertions: ${classifiedSimple.length}`
  );

  const insertionEvents = classifiedSimple;

  if (insertionEvents.length > 0) {
    console.log(`${now()} [Orchestration] ---- Detected Insertions ----`);

    for (const ev of insertionEvents) {
      const s = ev.structure;

      console.log(`\n=== INSERTION EVENT ===`);
      console.log(`chr=${ev.chr}`);
      console.log(`left=${ev.leftCoord} right=${ev.rightCoord}`);
      console.log(`insertedLength=${ev.insertedLength}`);
      console.log(`spanningReads=${ev.spanningReads.length}`);

      console.log(`--- STRUCTURE ---`);
      console.log(JSON.stringify(s, null, 2));

      console.log(`--- DETAILS ---`);
      console.log(JSON.stringify(ev.structureDetails, null, 2));
    }
    console.log(`${now()} [Orchestration] -----------------------------`);
  }
  // ---------------------------
  // 5. Dev JSON Dumps
  // ---------------------------

  if (isDev && dev?.dumpIntermediateJson) {
    await runStage("Dump intermediate JSON", async () => {
      fs.writeFileSync(
        path.join(workspacePath, "debug_splitReads.json"),
        JSON.stringify(splitReads, null, 2)
      );
      fs.writeFileSync(
        path.join(workspacePath, "debug_junctions.json"),
        JSON.stringify(junctions, null, 2)
      );
      fs.writeFileSync(
        path.join(workspacePath, "debug_clusters.json"),
        JSON.stringify(clusters, null, 2)
      );
      fs.writeFileSync(
        path.join(workspacePath, "debug_insertionEvents.json"),
        JSON.stringify(insertionEvents, null, 2)
      );
      return Promise.resolve();
    });
  }

  const totalDuration = Date.now() - pipelineStart;
  console.log(
    `${now()} [Orchestration] ===== PIPELINE COMPLETE (${totalDuration} ms) =====`
  );

  return {
    insertionEvents,
    miniContigs: [],
    assemblyMetrics: {},
    structuralMetrics: {
      splitReads: splitReads.length,
      junctions: junctions.length,
      clusters: clusters.length,
      simpleInsertions: classifiedSimple.length,
    },
  };
}
