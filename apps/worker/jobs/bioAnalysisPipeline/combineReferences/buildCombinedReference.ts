import fs from "fs";
import path from "path";
import type { BuildCombinedReferenceParams, BuildCombinedReferenceResult } from "./../types";
import appendFasta from "./appendFasta";
import indexCombinedReference from "./indexCombinedReference";
import { detectCassetteFromFasta } from "../tDNABorderDetector";
import { serializeError } from "@insertscout/logger";
import { logger } from "../../../worker/logger";

export default async function BuildCombinedReference({
  genomeFastaPath,
  assemblyFastaPath,
  workspacePath
}: BuildCombinedReferenceParams): Promise<BuildCombinedReferenceResult> {

  const stage = async <T>(name: string, fn: () => Promise<T>): Promise<T> => {
    const start = Date.now();
    logger.info({ stage: name }, "Combined reference stage started");
    try {
      const result = await fn();
      logger.info(
        { stage: name, durationMs: Date.now() - start },
        "Combined reference stage completed",
      );
      return result;
    } catch (err) {
      logger.error(
        {
          stage: name,
          durationMs: Date.now() - start,
          err: serializeError(err),
        },
        "Combined reference stage failed",
      );
      throw err;
    }
  };

  const combinedReferenceName = "genome.fasta";
  const combinedReferencePath = path.join(workspacePath, combinedReferenceName);
  const combinedIndexPath = combinedReferencePath + ".fai";

  await fs.promises.mkdir(workspacePath, { recursive: true });

  const out = fs.createWriteStream(combinedReferencePath);

  try {
    await stage("Append genome FASTA", async () =>
      appendFasta(genomeFastaPath, true, out)
    );

    const plasmidModel = await stage("Detect cassette + rotate plasmid", async () =>
      detectCassetteFromFasta(assemblyFastaPath)
    );

    const rotatedPlasmidPath = path.join(workspacePath, "rotated_plasmid.fasta");

    await stage("Write rotated plasmid", async () => {
      const wrappedSeq =
        plasmidModel.rotatedSequence.match(/.{1,80}/g)?.join("\n") ?? "";
      await fs.promises.writeFile(
        rotatedPlasmidPath,
        `>TI_PLASMID\n${wrappedSeq}\n`
      );
    });

    await stage("Append rotated plasmid", async () =>
      appendFasta(rotatedPlasmidPath, false, out)
    );

    await stage("Finalize combined FASTA stream", async () =>
      new Promise<void>((resolve, reject) => {
        out.on("error", reject);
        out.end(() => resolve());
      })
    );

    await stage("Index combined reference", async () =>
      indexCombinedReference({
        combinedReferencePath,
        combinedIndexPath,
      })
    );
    const fastaStats = await fs.promises.stat(combinedReferencePath);
    const indexStats = await fs.promises.stat(combinedIndexPath);
    return {
      combinedReferencePath,
      combinedReferenceName,
      combinedIndexPath,
      fastaSizeBytes: fastaStats.size,
      indexSizeBytes: indexStats.size,
      plasmidRotationOffset: plasmidModel.rotationOffset,
      cassetteLength: plasmidModel.cassette.length,
      originalPlasmidLength: plasmidModel.originalLength,
      rotatedPlasmidSequence: plasmidModel.rotatedSequence,
      backboneStart: plasmidModel.cassette.length,
    };
  } catch (err) {
    try { out.destroy(); } catch (_) { }
    throw err;
  }
}
