import { basename } from "path";
import type { PublishJobResultsInput } from "./types";
import { walkDir } from "../workerHelpers/walkdir";
import { Readable } from "stream";
import { stat } from "fs/promises";

export async function publishJobResults({
  storageProvider,
  jobId,
  workspacePath,
  results,
}: PublishJobResultsInput) {

  const jobArtifacts: string[] = await walkDir(workspacePath);

  // 1: Upload primary artifacts
  for (const artifact of jobArtifacts) {
    const stats = await stat(artifact);
    await storageProvider.storeFile({
      uploadType: "job_artifact", // or better: introduce "job_artifact"
      entityId: jobId,
      originalFilename: basename(artifact),
      source: { kind: "path", path: artifact, sizeBytes: stats.size }
    });
  };

  // 3: Upload insertion Loci JSON

  const insertionJson = JSON.stringify(results.insertionLoci, null, 2);
  const insertionBuffer = Buffer.from(insertionJson);

  await storageProvider.storeFile({
    uploadType: "job_artifact",
    entityId: jobId,
    originalFilename: "insertionLoci.json",
    source: { kind: "stream", stream: Readable.from(insertionBuffer), sizeBytes: insertionBuffer.length },
  });


  // 4: Upload manifest LAST
  const bamFilename = basename(results.bamPath);
  const baiFilename = `${bamFilename}.bai`;

  const manifest = {
    jobId,
    createdAt: new Date().toISOString(),
    files: {
      bam: bamFilename,
      index: baiFilename,
      insertionLoci: "insertionLoci.json",
    },
  };

  const manifestJson = JSON.stringify(manifest, null, 2);
  const manifestBuffer = Buffer.from(manifestJson);

  await storageProvider.storeFile({
    uploadType: "job_artifact",
    entityId: jobId,
    originalFilename: "manifest.json",
    source: {
      kind: "stream",
      stream: Readable.from(manifestBuffer),
      sizeBytes: manifestBuffer.length,
    },
  });
}
