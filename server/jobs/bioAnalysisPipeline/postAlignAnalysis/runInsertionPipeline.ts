import path from "path";

import BuildCombinedReference from "../combineReferences/buildCombinedReference";
import { runAlignmentBAM } from "../combineReferences/buildCombinedAlignmentBAM";

import { streamSamSegments } from "../generalHelpers/parseSAM";
import { classifyReads } from "./classifyReads";

import type { ExtractOpts } from "../types";
import type { RunInsertionPipelineParams, RunInsertionPipelineResult } from "./types";


export async function runInsertionPipeline({
  genomeFastaPath,
  plasmidAssemblyPath,
  readsFastqPath,
  workspacePath,
  threads,
  extractOpts = {}
}: RunInsertionPipelineParams): Promise<RunInsertionPipelineResult> {

  // ----------------------------------------------------
  // 1️⃣ Build combined reference (genome + rotated TI_PLASMID)
  // ----------------------------------------------------

  const combined = await BuildCombinedReference({
    genomeFastaPath,
    assemblyFastaPath: plasmidAssemblyPath,
    workspacePath
  });

  // ----------------------------------------------------
  // 2️⃣ Align reads → sorted, indexed BAM
  // ----------------------------------------------------

  const alignmentOutputDir = path.join(workspacePath, "alignment");

  const { bamPath } = await runAlignmentBAM({
    fastqPath: readsFastqPath,
    referencePath: combined.combinedReferencePath,
    outputPath: alignmentOutputDir,
    threads
  });

  // ----------------------------------------------------
  // 3️⃣ Stream alignments grouped by read
  // ----------------------------------------------------

  const resolvedOpts: Required<ExtractOpts> = {
    minMapQ: extractOpts.minMapQ ?? 0,
    minAlignLength: extractOpts.minAlignLength ?? 0,
    minReadGap: extractOpts.minReadGap ?? 10,
    softClipThreshold: extractOpts.softClipThreshold ?? 50
  };

  const readMap = await streamSamSegments(bamPath, resolvedOpts);

  // 🔬 DEBUG: Inspect raw plasmid alignment presence
  let plasmidSegments = 0;
  let readsWithPlasmid = 0;

  for (const [, segments] of readMap.entries()) {
    let hasPlasmid = false;

    for (const seg of segments) {
      if (seg.refName === "TI_PLASMID") {
        plasmidSegments++;
        hasPlasmid = true;
      }
    }

    if (hasPlasmid) readsWithPlasmid++;
  }

  console.log("RAW ALIGNMENT CHECK:", {
    totalReads: readMap.size,
    plasmidSegments,
    readsWithPlasmid
  });

  // ----------------------------------------------------
  // 4️⃣ Classify reads using plasmid structural metadata
  // ----------------------------------------------------

  const classifiedReads = classifyReads(
    readMap,
    resolvedOpts,
    {
      cassetteStart: 0,
      cassetteEnd: combined.cassetteLength,
      backboneStart: combined.backboneStart,
      plasmidLength: combined.originalPlasmidLength
    }
  );

  return {
    combinedReferencePath: combined.combinedReferencePath,
    bamPath,
    classifiedReads,

    plasmidRotationOffset: combined.plasmidRotationOffset,
    cassetteLength: combined.cassetteLength,
    originalPlasmidLength: combined.originalPlasmidLength,
    backboneStart: combined.backboneStart
  };
}
