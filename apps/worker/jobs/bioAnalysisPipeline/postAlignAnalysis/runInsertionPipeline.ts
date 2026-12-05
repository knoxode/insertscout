import path from "path";

import getOrCreateCombinedReference from "../combineReferences/getOrCreateCombinedReferences";
import { runAlignmentBAM } from "../combineReferences/buildCombinedAlignmentBAM";
import { streamSamSegments } from "../generalHelpers/parseSAM";
import { classifyReads } from "./classifyReads";
import { classifyReadsBorderMode } from "./classifyReadsBorderMode";

import type { ExtractOpts } from "../types";
import type { RunInsertionPipelineParams, RunInsertionPipelineResult } from "./types";
import { identInsertLoc } from "./identifyInsertionLoc";
import { rescueClippedFlanks } from "./rescueClippedFlanks";
import { logger } from "../../../worker/logger";


export async function runInsertionPipeline({
  genomeAssemblyDB,
  tdnaAssemblyDB,
  genomeFastaPath,
  plasmidAssemblyPath,
  readsFastqPath,
  workspacePath,
  threads,
  mode,
  extractOpts = {}
}: RunInsertionPipelineParams): Promise<RunInsertionPipelineResult> {

  // ----------------------------------------------------
  // 1️⃣ Build reference (conditional on mode)
  // ----------------------------------------------------

  let referencePath: string;

  let plasmidMetadata: {
    cassetteLength: number;
    originalPlasmidLength: number;
    backboneStart: number;
    plasmidRotationOffset: number;
  } | null = null;

  if (mode === "plasmid_assembly") {

    if (!plasmidAssemblyPath) {
      throw new Error(
        "plasmidAssemblyPath is required when mode === 'plasmid_assembly'"
      );
    }

    if (!genomeAssemblyDB) {
      throw new Error(
        "genomeAssemblyDB is required when mode === 'plasmid_assembly'"
      );
    }

    if (!tdnaAssemblyDB) {
      throw new Error(
        "tdnaAssemblyDB is required when mode === 'plasmid_assembly'"
      )
    }

    const combined = await getOrCreateCombinedReference({
      genomeAssemblyDB,
      tdnaAssemblyDB,
      genomeFastaPath,
      plasmidAssemblyPath: plasmidAssemblyPath,
      workspacePath
    });

    referencePath = combined.combinedReferencePath;

    plasmidMetadata = {
      cassetteLength: combined.cassetteLength!,
      originalPlasmidLength: combined.originalPlasmidLength!,
      backboneStart: combined.backboneStart!,
      plasmidRotationOffset: combined.plasmidRotationOffset!
    };

  } else {
    // Border-only mode → genome reference only
    referencePath = genomeFastaPath;
  }

  // ----------------------------------------------------
  // 2️⃣ Align reads → sorted, indexed BAM
  // ----------------------------------------------------

  const alignmentOutputDir = path.join(workspacePath, "alignment");

  const { bamPath } = await runAlignmentBAM({
    fastqPath: readsFastqPath,
    referencePath,
    outputPath: alignmentOutputDir,
    threads
  });

  // ----------------------------------------------------
  // 3️⃣ Stream alignments grouped by read
  // ----------------------------------------------------

  const resolvedOpts: Required<ExtractOpts> = {
    minMapQ: extractOpts.minMapQ ?? 10,
    minAlignLength: extractOpts.minAlignLength ?? 0,
    minReadGap: extractOpts.minReadGap ?? 10,
    softClipThreshold: extractOpts.softClipThreshold ?? 20
  };

  const readMap = await streamSamSegments(bamPath, resolvedOpts);

  // ----------------------------------------------------
  // 🔬 Debug alignment inspection
  // ----------------------------------------------------

  if (mode === "plasmid_assembly") {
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

    logger.debug(
      {
        totalReads: readMap.size,
        plasmidSegments,
        readsWithPlasmid,
      },
      "Raw alignment check",
    );
  }

  // ----------------------------------------------------
  // 4️⃣ Classify reads (strategy-based)
  // ----------------------------------------------------

  let classifiedReads;

  if (mode === "plasmid_assembly") {

    classifiedReads = classifyReads(
      readMap,
      resolvedOpts,
      {
        cassetteStart: 0,
        cassetteEnd: plasmidMetadata!.cassetteLength,
        backboneStart: plasmidMetadata!.backboneStart,
        plasmidLength: plasmidMetadata!.originalPlasmidLength
      }
    );

  } else {

    classifiedReads = classifyReadsBorderMode(
      readMap,
      resolvedOpts
    );

  }

  const countChimericReads = () => {
    let count = 0;
    for (const segments of readMap.values()) {
      const hasPlasmid = segments.some((s) => s.refName === "TI_PLASMID");
      const hasGenome = segments.some((s) => s.refName !== "TI_PLASMID");
      if (hasPlasmid && hasGenome) count++;
    }
    return count;
  };

  // How many reads already spanned the boundary before salvage. This is the
  // number the user sees as "primary" junction evidence.
  const primaryChimericReads = countChimericReads();

  // ----------------------------------------------------
  // 5️⃣ Rescue short genomic flanks from soft clips
  // ----------------------------------------------------
  // TAIL-PCR products are often <200 bp, so the genomic side can be too
  // short for the primary alignment to emit a second segment.
  let rescuedReadIds: string[] = [];

  if (mode === "plasmid_assembly" && plasmidMetadata) {
    const rescue = await rescueClippedFlanks({
      readMap,
      classifiedReads,
      referencePath,
      workspacePath,
      threads,
      cassetteLength: plasmidMetadata.cassetteLength,
      policy: {
        minClipLength: Number(
          process.env.CLIP_RESCUE_MIN_LENGTH ?? 20,
        ),
      },
    });
    rescuedReadIds = rescue.rescuedReadIds;
  }

  // ----------------------------------------------------
  // 6️⃣ Identify insertion loci (shared logic)
  // ----------------------------------------------------

  const minSupport = Number(process.env.INSERTION_MIN_SUPPORT ?? 2);

  const insertionLoci = identInsertLoc(
    readMap,
    classifiedReads,
    50,
    minSupport,
    new Set(rescuedReadIds),
  );

  // ----------------------------------------------------
  // 6️⃣ Summarise what the alignment actually contains
  // ----------------------------------------------------
  // TAIL-PCR routinely produces plasmid-only, genome-only and primer-only
  // products. Surfacing these counts makes it obvious whether a negative
  // result is due to the detector or to the input libraries.
  const classified: Record<string, number> = {};
  for (const read of classifiedReads) {
    classified[read.class] = (classified[read.class] ?? 0) + 1;
  }

  let plasmidMappedReads = 0;
  let genomeMappedReads = 0;

  for (const segments of readMap.values()) {
    const hasPlasmid = segments.some((s) => s.refName === "TI_PLASMID");
    const hasGenome = segments.some((s) => s.refName !== "TI_PLASMID");

    if (hasPlasmid) plasmidMappedReads++;
    if (hasGenome) genomeMappedReads++;
  }

  const chimericReads = countChimericReads();

  const diagnostics = {
    readsWithAlignments: readMap.size,
    classified,
    plasmidMappedReads,
    genomeMappedReads,
    primaryChimericReads,
    chimericReads,
    rescuedReads: rescuedReadIds.length,
  };

  // ----------------------------------------------------
  // 6️⃣ Return structured result
  // ----------------------------------------------------

  return {
    combinedReferencePath: referencePath,
    bamPath,
    classifiedReads,
    diagnostics,

    plasmidRotationOffset: plasmidMetadata?.plasmidRotationOffset ?? 0,
    cassetteLength: plasmidMetadata?.cassetteLength ?? 0,
    originalPlasmidLength: plasmidMetadata?.originalPlasmidLength ?? 0,
    backboneStart: plasmidMetadata?.backboneStart ?? 0,
    insertionLoci: insertionLoci
  };
}
