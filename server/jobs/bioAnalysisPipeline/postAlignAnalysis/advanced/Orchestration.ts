import path from "path";
import fs from "fs";
import { runAlignment } from "../../Alignment";
import { runAlignmentPAF } from "../../combineReferences/buildCombinedAlignmentPAF";
import BuildCombinedReference from "../../combineReferences/buildCombinedReference";
import type { AdvancedAnalysisResult } from "../../types";
import filterUnmappedReads from "../../filterUnmappedReads";
import extractSplitReadsFromPAF from "./extractSplitReads";
import { deriveJunctions } from "./deriveJunctions";
import { clusterJunctions } from "./clusterJunctions";
import { inferInsertionEvents } from "./inferInsertionEvents";
import { DevOptions } from "../types";



export async function Orchestration({
  fastqPath,
  workspacePath,
  referenceFastaPath,
  assemblyFastaPath,
  threads,
  dev
}: {
  fastqPath: string;
  workspacePath: string;
  referenceFastaPath: string;
  assemblyFastaPath: string;
  threads: number;
  dev?: DevOptions;
}): Promise<AdvancedAnalysisResult> {

  const isDev = dev?.enabled === true;

  const log = (...args: any[]) => {
    if (isDev && dev?.verbose) {
      console.log("[DEV]", ...args);
    }
  };

  // ---------------------------
  // 1. Combined Reference
  // ---------------------------

  let combinedReferencePath: string;

  if (isDev && dev?.existingCombinedReferencePath) {
    combinedReferencePath = dev.existingCombinedReferencePath;
    log("Using existing combined reference:", combinedReferencePath);
  } else {
    const ref = await BuildCombinedReference({
      genomeFastaPath: referenceFastaPath,
      assemblyFastaPath: assemblyFastaPath,
      workspacePath
    });
    combinedReferencePath = ref.combinedReferencePath;
  }

  // ---------------------------
  // 2. Alignment (PAF)
  // ---------------------------

  let pafPath: string;

  if (isDev && dev?.existingPafPath) {
    pafPath = dev.existingPafPath;
    log("Using existing PAF:", pafPath);
  } else {
    const pafResult = await runAlignmentPAF({
      fastqPath,
      referencePath: combinedReferencePath,
      outputPath: workspacePath,
      threads
    });
    pafPath = pafResult.pafPath;
  }

  // ---------------------------
  // 3. BAM (optional in dev)
  // ---------------------------

  let filteredOutBam: string | undefined;

  if (isDev && dev?.existingBamPath) {
    filteredOutBam = dev.existingBamPath;
    log("Using existing BAM:", filteredOutBam);
  } else {
    const { bamPath: alignedOutBam } = await runAlignment({
      fastqPath,
      referencePath: combinedReferencePath,
      outputPath: workspacePath,
      threads
    });

    const filtered = await filterUnmappedReads({
      inputBam: alignedOutBam,
      outputPath: workspacePath,
      threads
    });

    filteredOutBam = filtered.bamPath;
  }

  // ---------------------------
  // 4. Structural Pipeline
  // ---------------------------

  const splitReads = await extractSplitReadsFromPAF(pafPath, {
    minMapQ: 10,
    minAlignLength: 50
  });

  log("SplitReads:", splitReads.length);

  const junctions = deriveJunctions(splitReads);
  log("Junctions:", junctions.length);

  const clusters = clusterJunctions(junctions, {
    clusterWindow: 500,
    minSupport: 2
  });

  log("Clusters:", clusters.length);

  const insertionEvents = inferInsertionEvents(clusters, {
    maxPairDistance: 10000,
    requireSpanningReads: false
  });

  log("InsertionEvents:", insertionEvents.length);

  // ---------------------------
  // 5. Dump Intermediate Files (Dev Only)
  // ---------------------------

  if (isDev && dev?.dumpIntermediateJson) {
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
  }

  return {
    insertionEvents,
    miniContigs: [],
    assemblyMetrics: {},
    metrics: {}
  };
}
