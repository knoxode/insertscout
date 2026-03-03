import fs from "fs/promises";
import path from "path";
import type { PublishJobResultsInput } from "./types";

async function fileFromPath(filePath: string): Promise<File> {
  const buffer = await fs.readFile(filePath);
  return new File([buffer], path.basename(filePath));
}

export async function publishJobResults({
  storageProvider,
  jobId,
  workspacePath,
  analysis,
}: PublishJobResultsInput) {

  // 1️⃣ Upload primary artifacts

  const filteredBamPath = path.join(workspacePath, "filtered.bam");

  await storageProvider.storeJobFile(
    jobId,
    "filtered.bam",
    await fileFromPath(filteredBamPath)
  );

  await storageProvider.storeJobFile(
    jobId,
    "filtered.bam.bai",
    await fileFromPath(filteredBamPath + ".bai")
  );

  // 2️⃣ Upload analysis outputs

  await storageProvider.storeJobFile(
    jobId,
    "peaks.json",
    new File(
      [JSON.stringify(analysis.peaks, null, 2)],
      "peaks.json"
    )
  );

  // 3️⃣ Upload manifest LAST

  const manifest = {
    jobId,
    createdAt: new Date().toISOString(),
    mainRegion: analysis.mainRegion,
    files: {
      bam: "filtered.bam",
      index: "filtered.bam.bai",
      peaks: "peaks.json",
    },
  };

  await storageProvider.storeJobFile(
    jobId,
    "manifest.json",
    new File(
      [JSON.stringify(manifest, null, 2)],
      "manifest.json"
    )
  );
}
