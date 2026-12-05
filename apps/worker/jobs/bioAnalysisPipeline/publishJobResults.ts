import { basename } from "path";
import type { PublishJobResultsInput } from "./types";
import { walkDir } from "../workerHelpers/walkdir";
import { Readable } from "stream";
import { stat } from "fs/promises";
import { classifyArtifact } from "./utils/classifyArtifact";
import type { AnalysisArtifact as PublishedArtifact } from "@insertscout/core/analysis/artifacts";
import { createRunManifest } from "@insertscout/core/analysis/runArtifacts";
import { logger } from "../../worker/logger";

// The combined reference is already persisted in combined_fasta_cache.
// Never publish these per-run workspace intermediates: the FASTA is ~1 GB
// and would be duplicated for every sample.
const WORKSPACE_INTERMEDIATES = new Set([
  "genome.fasta",
  "genome.fasta.fai",
  "rotated_plasmid.fasta",
]);

export function isWorkspaceIntermediateArtifact(name: string): boolean {
  return (
    WORKSPACE_INTERMEDIATES.has(name) ||
    name.startsWith("combinedReference.fasta")
  );
}

export async function publishJobResults({
  storageProvider,
  jobId,
  jobRunId,
  workspacePath,
  results,
  projectId,
}: PublishJobResultsInput): Promise<PublishedArtifact[]> {

  const jobArtifacts: string[] = await walkDir(workspacePath);
  const published: PublishedArtifact[] = [];

  // 1: Upload primary artifacts
  for (const artifact of jobArtifacts) {
    const name = basename(artifact);
    if (isWorkspaceIntermediateArtifact(name)) continue;

    const stats = await stat(artifact);

    logger.info(
      {
        jobId,
        jobRunId,
        projectId,
        path: artifact,
        size: stats.size,
      },
      "Uploading artifact",
    );

    const storeResult = await storageProvider.storeFile({
      uploadType: "job_artifact",
      entityId: jobId,
      jobRunId,
      projectId,
      originalFilename: basename(artifact),
      source: { kind: "path", path: artifact, sizeBytes: stats.size }
    });

    published.push({
      type: classifyArtifact(basename(artifact)),
      path: storeResult.storedPath,
      sizeBytes: stats.size,
    });
  };

  // 3: Upload insertion Loci JSON

  const insertionJson = JSON.stringify(results.insertionLoci, null, 2);
  const insertionBuffer = Buffer.from(insertionJson);

  logger.info(
    { jobId, jobRunId, size: insertionBuffer.length },
    "Uploading insertionLoci.json",
  );

  const insertionStoreResult = await storageProvider.storeFile({
    uploadType: "job_artifact",
    entityId: jobId,
    jobRunId,
    projectId,
    originalFilename: "insertionLoci.json",
    source: { kind: "stream", stream: Readable.from(insertionBuffer), sizeBytes: insertionBuffer.length },
  });

  published.push({
    type: classifyArtifact("insertionLoci.json"),
    path: insertionStoreResult.storedPath,
    sizeBytes: insertionBuffer.length
  })


  // 4: Upload manifest LAST
  const bamFilename = basename(results.bamPath);
  const baiFilename = `${bamFilename}.bai`;

  const manifest = createRunManifest({
    jobId,
    bamFilename,
    baiFilename,
    insertionLociFilename: "insertionLoci.json",
    diagnostics: results.diagnostics,
  });

  const manifestJson = JSON.stringify(manifest, null, 2);
  const manifestBuffer = Buffer.from(manifestJson);

  logger.info(
    { jobId, jobRunId, size: manifestBuffer.length },
    "Uploading manifest.json",
  );

  const manifestStoreResult = await storageProvider.storeFile({
    uploadType: "job_artifact",
    entityId: jobId,
    jobRunId,
    projectId,
    originalFilename: "manifest.json",
    source: {
      kind: "stream",
      stream: Readable.from(manifestBuffer),
      sizeBytes: manifestBuffer.length,
    },
  });

  published.push({
    type: classifyArtifact("manifest.json"),
    path: manifestStoreResult.storedPath,
    sizeBytes: manifestBuffer.length
  })
  return published;
}
